import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getOrders, cancelOrder } from '../services/customerService';
import { useSession } from './SessionContext';
import { useRealtime } from './RealtimeContext';
import { useToast } from './ToastContext';
import { apiError } from '../utils/apiResponse';
import { buzz } from '../utils/haptics';

const OrdersContext = createContext(null);
const BILLABLE = ['preparing', 'ready', 'served']; // accepted by the kitchen: these are charged

// The server sends "seconds left"; it is turned into a local end time so a wrong phone clock cannot break the countdown.
const stamp = (o) => ({ ...o, endsAt: o.etaRemainingSec != null ? Date.now() + o.etaRemainingSec * 1000 : null });

// The guest's orders for this visit, kept live: status and time changes arrive instantly from the kitchen.
export function OrdersProvider({ children }) {
  const { session } = useSession();
  const { subscribe, reconnects } = useRealtime();
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const ref = useRef([]);
  ref.current = orders;

  // resolves true when the list was refreshed, false when it failed
  const load = useCallback(async (silent = false) => {
    if (!silent) { setLoading(true); setError(''); }
    try {
      const data = await getOrders();
      setOrders(data.orders.map(stamp));
      return true;
    } catch (e) {
      if (!silent) setError(apiError(e));
      return false;
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (reconnects > 0) load(true); }, [reconnects, load]);

  useEffect(() => subscribe('order:updated', (p) => {
    const cur = ref.current.find((o) => o.id === p.id);
    if (!cur) { load(true); return; }
    if (p.status !== cur.status) {
      if (p.status === 'preparing') toast.show(`${cur.code} accepted${p.etaMinutes ? `, ready in about ${p.etaMinutes} min` : ''}`, { type: 'success' });
      if (p.status === 'ready') { toast.show(`${cur.code} is ready and on its way`, { type: 'success', ms: 5000 }); buzz(); }
      if (p.status === 'rejected') toast.show(`${cur.code} could not be prepared`, { type: 'error', ms: 6000 });
    } else if (p.status === 'preparing' && p.etaMinutes && p.etaMinutes !== cur.etaMinutes) {
      toast.show(`Kitchen update: ready in about ${p.etaMinutes} min`);
    }
    setOrders((prev) => prev.map((o) => (o.id === p.id
      ? stamp({ ...o, status: p.status, etaMinutes: p.etaMinutes, etaRemainingSec: p.etaRemainingSec ?? null, rejectReason: p.rejectReason })
      : o)));
  }), [subscribe, load, toast]);

  const addOrder = useCallback((order) => setOrders((prev) => (prev.some((o) => o.id === order.id) ? prev : [stamp(order), ...prev])), []);

  // the guest cancels an order the kitchen has not accepted yet
  const cancel = useCallback(async (id) => {
    const dto = await cancelOrder(id);
    setOrders((prev) => prev.map((o) => (o.id === id ? stamp(dto) : o)));
    return dto;
  }, []);

  const value = useMemo(() => {
    const billable = orders.filter((o) => BILLABLE.includes(o.status));
    const pending = orders.filter((o) => o.status === 'pending');
    return {
      orders,
      loading,
      error,
      reload: load,
      addOrder,
      cancel,
      pending,
      pendingTotal: pending.reduce((n, o) => n + o.total, 0),
      activeCount: orders.filter((o) => ['pending', 'preparing', 'ready'].includes(o.status)).length,
      subtotal: billable.reduce((n, o) => n + o.total, 0), // only accepted orders are billed
      taxRate: session?.outletInfo?.taxRate || 0,
    };
  }, [orders, loading, error, load, addOrder, cancel, session]);

  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>;
}

export const useOrders = () => useContext(OrdersContext);
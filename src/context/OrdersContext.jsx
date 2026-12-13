import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getOrders } from '../services/customerService';
import { useSession } from './SessionContext';
import { useRealtime } from './RealtimeContext';
import { useToast } from './ToastContext';
import { apiError } from '../utils/apiResponse';
import { buzz } from '../utils/haptics';

const OrdersContext = createContext(null);
const DEAD = ['rejected', 'cancelled'];
// the clock on the guest's phone may differ from the server's, so the countdown is anchored to "seconds left" at the moment it was received
const anchor = (o) => ({ ...o, etaEnd: o.status === 'preparing' && o.etaRemainingSec != null ? Date.now() + o.etaRemainingSec * 1000 : null });

// The guest's orders for this visit, kept live: status and time changes arrive instantly from the kitchen.
export function OrdersProvider({ children }) {
  const { session, moveTo } = useSession();
  const { subscribe, reconnects } = useRealtime();
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const ref = useRef([]);
  ref.current = orders;

  const moved = useCallback((table) => {
    if (moveTo(table)) toast.show(`You are now at table ${table}`, { type: 'success', ms: 5000 });
  }, [moveTo, toast]);

  // resolves with the error text, or '' when the list is up to date
  const load = useCallback(async (silent = false) => {
    if (!silent) { setLoading(true); setError(''); }
    try {
      const data = await getOrders();
      setOrders(data.orders.map(anchor));
      setError('');
      moved(data.table);
      return '';
    } catch (e) {
      if (!silent) setError(apiError(e));
      return apiError(e);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [moved]);

  useEffect(() => subscribe('session:moved', (p) => moved(p?.table)), [subscribe, moved]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (reconnects > 0) load(true); }, [reconnects, load]);

  useEffect(() => subscribe('order:updated', (p) => {
    const cur = ref.current.find((o) => o.id === p.id);
    if (!cur) { load(true); return; }
    if (p.status !== cur.status) {
      if (p.status === 'preparing') toast.show(`${cur.code} accepted${p.etaMinutes ? `, ready in about ${p.etaMinutes} min` : ''}`, { type: 'success' });
      if (p.status === 'ready') { toast.show(`${cur.code} is ready and on its way`, { type: 'success', ms: 5000 }); buzz(); }
      if (p.status === 'rejected') toast.show(`${cur.code} could not be prepared`, { type: 'error', ms: 6000 });
    } else if (p.status === 'preparing' && p.itemsReady > (cur.itemsReady || 0) && p.itemsReady < p.itemsTotal) {
      toast.show(`${p.itemsReady} of ${p.itemsTotal} items of ${cur.code} are ready`, { type: 'success' });
    } else if (p.status === 'preparing' && p.etaMinutes && p.etaMinutes !== cur.etaMinutes) {
      toast.show(`Kitchen update: ready in about ${p.etaMinutes} min`);
    }
    setOrders((prev) => prev.map((o) => (o.id === p.id ? anchor({ ...o, status: p.status, etaMinutes: p.etaMinutes, etaRemainingSec: p.etaRemainingSec, rejectReason: p.rejectReason, ...(p.refundStatus ? { refundStatus: p.refundStatus } : {}), ...(p.items ? { items: p.items, itemsReady: p.itemsReady, itemsTotal: p.itemsTotal } : {}) }) : o)));
  }), [subscribe, load, toast]);

  const addOrder = useCallback((order) => setOrders((prev) => (prev.some((o) => o.id === order.id) ? prev : [anchor(order), ...prev])), []);

  const value = useMemo(() => {
    const live = orders.filter((o) => !DEAD.includes(o.status));
    return {
      orders,
      loading,
      error,
      reload: load,
      addOrder,
      activeCount: orders.filter((o) => ['pending', 'preparing', 'ready'].includes(o.status)).length,
      subtotal: live.filter((o) => !o.prepaid).reduce((n, o) => n + o.total, 0), // still to be paid
      taxRate: session?.outletInfo?.taxRate || 0,
    };
  }, [orders, loading, error, load, addOrder, session]);

  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>;
}

export const useOrders = () => useContext(OrdersContext);

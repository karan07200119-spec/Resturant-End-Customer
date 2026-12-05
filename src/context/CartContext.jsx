import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSession } from './SessionContext';
import { useMenu } from './MenuContext';
import { useToast } from './ToastContext';
import { cartStore } from '../utils/storage';
import { plural } from '../utils/format';

const CartContext = createContext(null);
const MAX_QTY = 20;

// The cart only stores { qty, note } per item id, so prices and names always come from the latest menu.
export function CartProvider({ children }) {
  const { session } = useSession();
  const { byId, fresh } = useMenu();
  const toast = useToast();
  const sid = session.session.id;
  const [lines, setLines] = useState(() => cartStore.read(sid));

  useEffect(() => { cartStore.write(sid, lines); }, [sid, lines]);

  // Items that became unavailable are removed once a fresh menu has loaded.
  useEffect(() => {
    if (!fresh) return;
    const gone = Object.keys(lines).filter((id) => !byId[id]);
    if (!gone.length) return;
    setLines((prev) => { const next = { ...prev }; gone.forEach((id) => delete next[id]); return next; });
    toast.show(`${plural(gone.length, 'item')} no longer available, removed from your cart`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, byId]);

  const upsert = useCallback((item, qty, note = '') => {
    setLines((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[item.id];
      else next[item.id] = { qty: Math.min(qty, MAX_QTY), note: note.trim().slice(0, 200) };
      return next;
    });
  }, []);

  const add = useCallback((item) => setLines((prev) => ({ ...prev, [item.id]: { qty: Math.min((prev[item.id]?.qty || 0) + 1, MAX_QTY), note: prev[item.id]?.note || '' } })), []);
  const decrease = useCallback((id) => setLines((prev) => {
    const next = { ...prev };
    if (!next[id]) return prev;
    if (next[id].qty <= 1) delete next[id]; else next[id] = { ...next[id], qty: next[id].qty - 1 };
    return next;
  }), []);
  const setNote = useCallback((id, note) => setLines((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], note: note.slice(0, 200) } } : prev)), []);
  const clear = useCallback(() => setLines({}), []);

  const value = useMemo(() => {
    const entries = Object.entries(lines).map(([id, l]) => ({ item: byId[id], id, ...l })).filter((x) => x.item);
    return {
      lines,
      entries,
      count: entries.reduce((n, e) => n + e.qty, 0),
      subtotal: entries.reduce((n, e) => n + e.item.price * e.qty, 0),
      qtyOf: (id) => lines[id]?.qty || 0,
      noteOf: (id) => lines[id]?.note || '',
      upsert, add, decrease, setNote, clear,
    };
  }, [lines, byId, upsert, add, decrease, setNote, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);

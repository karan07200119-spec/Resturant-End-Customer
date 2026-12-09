import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSession } from './SessionContext';
import { useMenu } from './MenuContext';
import { useToast } from './ToastContext';
import { cartStore } from '../utils/storage';
import { plural } from '../utils/format';
import { lineKey, cleanPicks, unitPrice, optionsText } from '../utils/options';

const CartContext = createContext(null);
const MAX_QTY = 20;

// The cart stores { itemId, qty, note, picks } per line. The same dish with different choices (Half vs Full) is a separate line.
// Prices and names always come from the latest menu.
export function CartProvider({ children }) {
  const { session } = useSession();
  const { byId, fresh } = useMenu();
  const toast = useToast();
  const sid = session.session.id;
  const [lines, setLines] = useState(() => {
    const stored = cartStore.read(sid);
    // carts saved by the older version had no itemId
    return Object.fromEntries(Object.entries(stored).map(([k, l]) => [k, { itemId: l.itemId || k.split('~')[0], qty: l.qty, note: l.note || '', picks: l.picks || {} }]));
  });

  useEffect(() => { cartStore.write(sid, lines); }, [sid, lines]);

  // Items that became unavailable are removed once a fresh menu has loaded.
  useEffect(() => {
    if (!fresh) return;
    const gone = Object.entries(lines).filter(([, l]) => !byId[l.itemId]).map(([k]) => k);
    if (!gone.length) return;
    setLines((prev) => { const next = { ...prev }; gone.forEach((k) => delete next[k]); return next; });
    toast.show(`${plural(gone.length, 'item')} no longer available, removed from your cart`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, byId]);

  // Put a line in the cart (from the item sheet). editKey = the line being edited, which is replaced.
  const upsert = useCallback((item, qty, note = '', picks = {}, editKey = null) => {
    setLines((prev) => {
      const next = { ...prev };
      if (editKey) delete next[editKey];
      const key = lineKey(item.id, picks);
      if (qty <= 0) { delete next[key]; return next; }
      next[key] = { itemId: item.id, qty: Math.min(qty, MAX_QTY), note: note.trim().slice(0, 200), picks };
      return next;
    });
  }, []);

  // One tap on dishes without choices.
  const add = useCallback((item) => setLines((prev) => {
    const key = item.id;
    return { ...prev, [key]: { itemId: item.id, qty: Math.min((prev[key]?.qty || 0) + 1, MAX_QTY), note: prev[key]?.note || '', picks: {} } };
  }), []);
  const inc = useCallback((key) => setLines((prev) => (prev[key] ? { ...prev, [key]: { ...prev[key], qty: Math.min(prev[key].qty + 1, MAX_QTY) } } : prev)), []);
  const decrease = useCallback((key) => setLines((prev) => {
    const next = { ...prev };
    if (!next[key]) return prev;
    if (next[key].qty <= 1) delete next[key]; else next[key] = { ...next[key], qty: next[key].qty - 1 };
    return next;
  }), []);
  const setNote = useCallback((key, note) => setLines((prev) => (prev[key] ? { ...prev, [key]: { ...prev[key], note: note.slice(0, 200) } } : prev)), []);
  const clear = useCallback(() => setLines({}), []);

  const value = useMemo(() => {
    const entries = Object.entries(lines).map(([key, l]) => {
      const item = byId[l.itemId];
      if (!item) return null;
      const picks = cleanPicks(item, l.picks);
      return { key, id: l.itemId, item, qty: l.qty, note: l.note, picks, unit: unitPrice(item, picks), optionsText: optionsText(item, picks) };
    }).filter(Boolean);
    return {
      lines,
      entries,
      count: entries.reduce((n, e) => n + e.qty, 0),
      subtotal: entries.reduce((n, e) => n + e.unit * e.qty, 0),
      qtyOf: (id) => entries.filter((e) => e.id === id).reduce((n, e) => n + e.qty, 0), // all lines of this dish
      lineOf: (key) => entries.find((e) => e.key === key),
      upsert, add, inc, decrease, setNote, clear,
    };
  }, [lines, byId, upsert, add, inc, decrease, setNote, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);

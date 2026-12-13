import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { sessionStore, cartStore, menuCache, lastPath, receiptStore } from '../utils/storage';

const SessionContext = createContext(null);

// Holds the guest's dining session (created when they enter the Visit ID).
export function SessionProvider({ children }) {
  const [session, setSession] = useState(() => sessionStore.read());
  const [ended, setEnded] = useState(null);
  const ref = useRef(session);
  ref.current = session;

  const start = useCallback((data, slug, outlet) => {
    const s = { token: data.token, slug, outlet, session: data.session, restaurant: data.restaurant, outletInfo: data.outlet };
    sessionStore.write(s);
    ref.current = s;
    setSession(s);
    setEnded(null);
  }, []);

  // staff moved the group: keep the new number; returns true only when it really changed
  const moveTo = useCallback((table) => {
    const cur = ref.current;
    if (!table || !cur || cur.session.table === table) return false;
    const next = { ...cur, session: { ...cur.session, table } };
    sessionStore.write(next);
    ref.current = next;
    setSession(next);
    return true;
  }, []);

  const end = useCallback((reason, extra = {}) => {
    const prev = ref.current;
    if (!prev) return;
    ref.current = null;
    cartStore.clear(prev.session.id);
    menuCache.clear(prev.session.id);
    if (reason !== 'expired') receiptStore.write({ token: prev.token, sid: prev.session.id, at: Date.now() });
    sessionStore.clear();
    lastPath.clear();
    setEnded({ reason, reviewUrl: prev.outletInfo?.googleReviewUrl || '', slug: prev.slug, outlet: prev.outlet, restaurant: prev.restaurant, table: prev.session.table, ...extra });
    setSession(null);
  }, []);

  useEffect(() => {
    const lost = (e) => end(e.detail?.code === 'SESSION_ENDED' ? 'closed' : 'expired');
    window.addEventListener('dine:session-lost', lost);
    return () => window.removeEventListener('dine:session-lost', lost);
  }, [end]);

  const value = useMemo(() => ({ session, ended, start, end, moveTo, dismissEnded: () => { receiptStore.clear(); setEnded(null); } }), [session, ended, start, end, moveTo]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);

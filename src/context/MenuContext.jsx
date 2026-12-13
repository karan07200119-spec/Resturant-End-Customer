import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getMenu } from '../services/customerService';
import { useSession } from './SessionContext';
import { menuCache } from '../utils/storage';
import { apiError } from '../utils/apiResponse';

const MenuContext = createContext(null);
const empty = { items: [], categories: [], loading: true, error: '', fresh: false };

// Loads the menu once, shows the saved copy instantly on the next visit, and refreshes quietly in the background.
export function MenuProvider({ children }) {
  const { session } = useSession();
  const sid = session?.session.id;
  const [state, setState] = useState(empty);

  const load = useCallback(async (silent = false) => {
    if (!sid) return;
    if (!silent) setState((s) => ({ ...s, loading: s.items.length === 0, error: '' }));
    try {
      const data = await getMenu();
      menuCache.write(sid, data);
      setState({ items: data.items, categories: data.categories, payFirst: !!data.payFirst, loading: false, error: '', fresh: true });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: s.items.length ? '' : apiError(e) }));
    }
  }, [sid]);

  useEffect(() => {
    if (!sid) { setState(empty); return undefined; }
    const cached = menuCache.read(sid);
    if (cached) setState({ items: cached.items, categories: cached.categories, payFirst: !!cached.payFirst, loading: false, error: '', fresh: false });
    load(!!cached);
    const timer = setInterval(() => load(true), 5 * 60 * 1000);
    const onVisible = () => document.visibilityState === 'visible' && load(true);
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [sid, load]);

  const value = useMemo(() => ({
    ...state,
    byId: Object.fromEntries(state.items.map((i) => [i.id, i])),
    reload: load,
  }), [state, load]);

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

export const useMenu = () => useContext(MenuContext);

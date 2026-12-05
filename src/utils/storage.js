import { tokenExpired } from './jwt';

const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
const drop = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

const SESSION = 'dine_session';

export const sessionStore = {
  read() {
    const s = read(SESSION);
    if (!s?.token || tokenExpired(s.token)) { if (s) drop(SESSION); return null; }
    return s;
  },
  write: (s) => write(SESSION, s),
  clear: () => drop(SESSION),
};

export const cartStore = { read: (sid) => read(`dine_cart_${sid}`) || {}, write: (sid, v) => write(`dine_cart_${sid}`, v), clear: (sid) => drop(`dine_cart_${sid}`) };
export const menuCache = { read: (sid) => read(`dine_menu_${sid}`), write: (sid, v) => write(`dine_menu_${sid}`, v), clear: (sid) => drop(`dine_menu_${sid}`) };
export const flagStore = { read: (k) => read(`dine_flag_${k}`), write: (k, v) => write(`dine_flag_${k}`, v), clear: (k) => drop(`dine_flag_${k}`) };

export const lastPath = {
  read: () => { try { return localStorage.getItem('dine_last'); } catch { return null; } },
  write: (p) => { try { localStorage.setItem('dine_last', p); } catch { /* ignore */ } },
  clear: () => drop('dine_last'),
};

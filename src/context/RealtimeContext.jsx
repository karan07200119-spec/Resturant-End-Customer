import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { env } from '../config/env';
import { useSession } from './SessionContext';

const RealtimeContext = createContext({ subscribe: () => () => {}, connected: false, reconnects: 0 });

// One live connection for the session. `reconnects` rises after every reconnection so screens can reload what they missed.
export function RealtimeProvider({ children }) {
  const { session } = useSession();
  const token = session?.token;
  const listeners = useRef(new Map());
  const everConnected = useRef(false);
  const [connected, setConnected] = useState(false);
  const [reconnects, setReconnects] = useState(0);

  useEffect(() => {
    if (!token) return undefined;
    const socket = io(env.socketUrl, { auth: { token }, transports: ['websocket', 'polling'], reconnectionDelayMax: 10000 });
    socket.on('connect', () => {
      setConnected(true);
      if (everConnected.current) setReconnects((n) => n + 1);
      everConnected.current = true;
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', (err) => { if (err?.message === 'unauthorized') socket.disconnect(); });
    socket.onAny((event, ...args) => listeners.current.get(event)?.forEach((fn) => fn(...args)));
    return () => { socket.disconnect(); setConnected(false); };
  }, [token]);

  const subscribe = useCallback((event, fn) => {
    const map = listeners.current;
    if (!map.has(event)) map.set(event, new Set());
    map.get(event).add(fn);
    return () => map.get(event)?.delete(fn);
  }, []);

  const value = useMemo(() => ({ subscribe, connected, reconnects }), [subscribe, connected, reconnects]);
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export const useRealtime = () => useContext(RealtimeContext);

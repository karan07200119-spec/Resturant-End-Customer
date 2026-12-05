import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';

const ToastContext = createContext({ show: () => {} });
const ICONS = { success: CheckCircle2, info: Info, error: AlertCircle };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const id = useRef(0);

  const show = useCallback((message, { type = 'info', ms = 3600 } = {}) => {
    const key = ++id.current;
    setToasts((t) => [...t.slice(-2), { key, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.key !== key)), ms);
  }, []);

  const value = useMemo(() => ({ show, error: (m) => show(m, { type: 'error', ms: 5200 }), success: (m) => show(m, { type: 'success' }) }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICONS[t.type];
          return <div key={t.key} className={`toast toast--${t.type}`} role="status"><Icon size={18} /><span>{t.message}</span></div>;
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

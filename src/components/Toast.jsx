import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Icon } from './Icons.jsx';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, type = 'success' }) => {
      const id = crypto.randomUUID();
      setToasts((current) => [...current, { id, title, message, type }]);
      window.setTimeout(() => removeToast(id), 3600);
    },
    [removeToast],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3 sm:bottom-6 sm:right-6">
        {toasts.map((toast) => {
          const isError = toast.type === 'error';
          const isInfo = toast.type === 'info';

          return (
            <div
              key={toast.id}
              className="animate-fadeIn rounded-2xl border p-4 text-sm shadow-soft backdrop-blur-lg bg-white border-slate-200 dark:bg-white/10 dark:border-white/10"
              role="status"
            >
              <div className="flex gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    isError ? 'bg-danger/10 text-danger' : isInfo ? 'bg-primary/10 text-primary' : 'bg-success/10 text-success'
                  }`}
                >
                  <Icon name={isError ? 'alert' : isInfo ? 'sparkles' : 'check'} className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900 dark:text-white">{toast.title}</p>
                  {toast.message ? <p className="mt-0.5 text-slate-500 dark:text-muted">{toast.message}</p> : null}
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="rounded-lg p-1 text-slate-400 dark:text-muted transition hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-700 dark:hover:text-white"
                  aria-label="Dismiss notification"
                >
                  <Icon name="close" className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }

  return context;
}

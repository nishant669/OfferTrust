import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { sanitizeText } from '../utils/sanitize';

const ToastContext = createContext(null);

/**
 * Isolated toast notification provider so transient alerts never trigger
 * re-renders across main application data consumers.
 */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ id: Date.now(), message: sanitizeText(message, 220), tone });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const value = useMemo(
    () => ({ toast, showToast, dismissToast }),
    [toast, showToast, dismissToast]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

/**
 * Hook to access isolated toast notifications.
 *
 * @returns {{toast: object|null, showToast: Function, dismissToast: Function}}
 */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider.');
  }
  return ctx;
}

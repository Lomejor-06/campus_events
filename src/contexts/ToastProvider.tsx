import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ToastContext, type ToastApi, type ToastOptions, type ToastVariant } from './toast';

interface ToastItem extends ToastOptions {
  id: number;
}

const ICONS: Record<ToastVariant, { icon: string; tone: string }> = {
  success: { icon: 'bi-check-circle-fill', tone: 'green' },
  error: { icon: 'bi-exclamation-octagon-fill', tone: 'red' },
  warning: { icon: 'bi-exclamation-triangle-fill', tone: 'amber' },
  info: { icon: 'bi-info-circle-fill', tone: '' },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const navigate = useNavigate();
  const { t } = useTranslation();

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((item) => item.id !== id)), []);

  const show = useCallback(
    (options: ToastOptions) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-3), { ...options, id }]);
      const duration = options.duration ?? (options.variant === 'error' ? 7000 : 5000);
      window.setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (message, title) => show({ message, title, variant: 'success' }),
      error: (message, title) => show({ message, title, variant: 'error' }),
      info: (message, title) => show({ message, title, variant: 'info' }),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => {
          const look = ICONS[toast.variant ?? 'info'];
          const open = () => {
            if (!toast.to) return;
            dismiss(toast.id);
            navigate(toast.to);
          };
          return (
            <div
              key={toast.id}
              className={`app-toast${toast.to ? ' clickable' : ''}`}
              role={toast.variant === 'error' ? 'alert' : 'status'}
              onClick={open}
            >
              <span className={`icon-tile ${look.tone}`} style={{ width: '2.25rem', height: '2.25rem', fontSize: '1rem' }}>
                <i className={`bi ${toast.icon ?? look.icon}`} aria-hidden="true" />
              </span>
              <div className="flex-grow-1 min-w-0">
                {toast.title && <div className="toast-title">{toast.title}</div>}
                <div className={toast.title ? 'toast-text' : 'toast-title fw-semibold'}>{toast.message}</div>
              </div>
              <button
                type="button"
                className="btn-close btn-sm flex-shrink-0"
                aria-label={t('common.close')}
                onClick={(e) => {
                  e.stopPropagation();
                  dismiss(toast.id);
                }}
              />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

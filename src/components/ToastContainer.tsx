import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-4 right-4 lg:left-auto lg:right-6 z-50 flex flex-col gap-2 items-center lg:items-end pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 max-w-md w-full lg:w-auto bg-[#141413] dark:bg-[#F5F3EE] text-[#FAF9F6] dark:text-[#141413] px-4 py-3 rounded-xl shadow-lg border border-white/10 dark:border-black/10 text-sm"
        >
          <span className="flex-1 leading-snug">{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                dismissToast(toast.id);
              }}
              className="text-xs font-semibold text-[#B79CFF] dark:text-[#6C47FF] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

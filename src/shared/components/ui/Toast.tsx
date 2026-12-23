/* ============================================================================
   DungeonMaster — Toast (Passo 45/50)
   Notificação toast não-intrusiva com suporte a ações de retry e auto-fechamento.
   ============================================================================ */

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useToastStore } from '@core/notifications';
import type { Toast, ToastType } from '@core/notifications';

const TYPE_COLORS: Record<ToastType, { bg: string; border: string; text: string }> = {
  success: {
    bg: 'dm-bg-emerald/10',
    border: 'dm-border-emerald/30',
    text: 'dm-text-emerald',
  },
  error: {
    bg: 'dm-bg-crimson/10',
    border: 'dm-border-crimson/30',
    text: 'dm-text-crimson',
  },
  warning: {
    bg: 'dm-bg-amber/10',
    border: 'dm-border-amber/30',
    text: 'dm-text-amber',
  },
  info: {
    bg: 'dm-bg-blue/10',
    border: 'dm-border-blue/30',
    text: 'dm-text-blue',
  },
};

interface ToastProps {
  toast: Toast;
}

export type { ToastProps };

export function Toast({ toast }: ToastProps) {
  const { removeToast } = useToastStore((s) => ({
    removeToast: s.removeToast,
  }));

  const style = TYPE_COLORS[toast.type];

  useEffect(() => {
    if (toast.duration && toast.duration > 0) {
      const timer = setTimeout(() => removeToast(toast.id), toast.duration);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [toast.id, toast.duration, removeToast]);

  return (
    <div
      className={`flex items-start gap-3 rounded-md border p-3 ${style.bg} ${style.border}`}
      role="alert"
    >
      <div className="flex-shrink-0">{toastIcon(toast.type)}</div>
      <div className="min-w-0 flex-1">
        <h4 className={`dm-text-sm dm-font-ui ${style.text} font-medium`}>{toast.title}</h4>
        {toast.message && <p className="dm-text-xs dm-text-muted mt-0.5">{toast.message}</p>}
      </div>
      {toast.action && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            const action = toast.action;
            if (action) {
              action.onClick();
            }
            removeToast(toast.id);
          }}
          className="dm-text-[10px] dm-font-ui ${style.text} hover:dm-text-primary px-2 py-1 underline underline-offset-2"
        >
          {toast.action!.label}
        </button>
      )}
      <button
        onClick={() => removeToast(toast.id)}
        className="dm-text-xs dm-text-muted hover:dm-text-primary"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}

function toastIcon(type: ToastType): string {
  switch (type) {
    case 'error':
      return '⚠️';
    case 'success':
      return '✅';
    case 'warning':
      return '⚠️';
    case 'info':
      return 'ℹ️';
  }
}

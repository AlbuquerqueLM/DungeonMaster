/* ============================================================================
   DungeonMaster — Drawer (Passo 04/50)
   Painel lateral com animação de entrada/saída e fechamento via Esc.
   ============================================================================ */

import { useEffect, useCallback } from 'react';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  side?: 'left' | 'right';
  width?: string;
}

export function Drawer({
  open,
  onClose,
  title,
  children,
  side = 'right',
  width = 'w-80',
}: DrawerProps) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, handleKeyDown]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label={title ?? 'Painel'}
    >
      {/* Backdrop */}
      <div
        className={`bg-dm-bg-void/60 absolute inset-0 backdrop-blur-sm ${
          side === 'left' ? 'left-0 right-auto' : 'left-auto right-0'
        }`}
        onClick={onClose}
      />
      {/* Painel */}
      <div
        className={[
          'dm-bg-elevated dm-border-strong dm-shadow-lg dm-animate-slide-up border-l',
          'fixed inset-y-0 z-50 flex h-full flex-col',
          width,
          side === 'left' ? 'left-0' : 'right-0',
        ]
          .filter(Boolean)
          .join('')}
      >
        {title && (
          <div className="dm-border-subtle flex items-center justify-between border-b px-6 py-4">
            <h3 className="dm-font-display dm-text-base dm-text-primary">{title}</h3>
            <button
              onClick={onClose}
              className="dm-text-muted hover:dm-text-primary rounded-sm p-1 transition-colors"
              aria-label="Fechar painel"
            >
              ✕
            </button>
          </div>
        )}
        <div className="flex-1 overflow-auto p-6">{children}</div>
      </div>
    </div>
  );
}

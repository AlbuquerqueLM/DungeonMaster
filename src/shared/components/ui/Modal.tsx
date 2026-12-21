/* ============================================================================
   DungeonMaster — Modal (Passo 04/50)
   Overlay com backdrop blur, animação suave e fechamento via Esc.
   ============================================================================ */

import { useEffect, useCallback } from 'react';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}

const SIZE_CLASSES: Record<string, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  full: 'max-w-[90vw] max-h-[90vh]',
};

export function Modal({ open, onClose, title, children, size = 'md' }: ModalProps) {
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
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={title ?? 'Modal'}
    >
      {/* Backdrop */}
      <div className="bg-dm-bg-void/70 absolute inset-0 backdrop-blur-md" onClick={onClose} />
      {/* Container */}
      <div
        className={[
          'dm-bg-elevated dm-border-strong dm-shadow-lg dm-animate-fade-in rounded-xl border',
          'm-4 flex w-full max-w-2xl flex-col',
          SIZE_CLASSES[size],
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
              aria-label="Fechar modal"
            >
              ✕
            </button>
          </div>
        )}
        <div className="overflow-auto p-6">{children}</div>
      </div>
    </div>
  );
}

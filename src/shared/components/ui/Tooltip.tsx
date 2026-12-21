/* ============================================================================
   DungeonMaster — Tooltip (Passo 04/50)
   Tooltip rico com suporte a atalhos de teclado em <kbd>.
   ============================================================================ */

import { useState } from 'react';

export interface TooltipProps {
  children: React.ReactNode;
  content: string;
  keyboardShortcut?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
}

export function Tooltip({ children, content, keyboardShortcut, placement = 'top' }: TooltipProps) {
  const [visible, setVisible] = useState(false);

  const PLACEMENT_CLASSES: Record<string, string> = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      {visible && (
        <div
          className={[
            'dm-bg-obsidian dm-text-primary dm-text-xs dm-font-mono dm-shadow-lg dm-border-subtle absolute z-50 whitespace-nowrap rounded-md border px-2 py-1',
            PLACEMENT_CLASSES[placement],
          ]
            .filter(Boolean)
            .join('')}
          role="tooltip"
        >
          {content}
          {keyboardShortcut && (
            <span className="dm-text-[10px] dm-text-muted mt-1 block">
              <kbd className="dm-bg-slate dm-border-subtle rounded border px-1">
                {keyboardShortcut}
              </kbd>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

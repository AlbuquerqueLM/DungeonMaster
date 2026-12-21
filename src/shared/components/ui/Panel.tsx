/* ============================================================================
   DungeonMaster — Panel (Passo 04/50)
   Container lateral ou principal com cabeçalho opcional e ações rápidas.
   ============================================================================ */

import { ReactNode } from 'react';

export interface PanelProps {
  children: ReactNode;
  header?: ReactNode;
  className?: string;
}

export function Panel({ children, header, className }: PanelProps) {
  return (
    <div
      className={[
        'dm-bg-obsidian dm-border-subtle dm-shadow rounded-md border',
        'flex h-full flex-col',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      {header && <div className="dm-border-subtle border-b px-4 py-3">{header}</div>}
      <div className="flex-1 overflow-auto p-4">{children}</div>
    </div>
  );
}

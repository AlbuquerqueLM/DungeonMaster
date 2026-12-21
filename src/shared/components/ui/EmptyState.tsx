/* ============================================================================
   DungeonMaster — EmptyState (Passo 04/50)
   Componente padrão para abas vazias com ícone RPG, título, descrição e ação.
   ============================================================================ */

import { ReactNode } from 'react';

export interface EmptyStateProps {
  icon: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={[
        'dm-bg-slate dm-border-subtle dm-shadow rounded-lg border',
        'flex flex-col items-center justify-center p-12 text-center',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      <div className="dm-bg-elevated dm-border-subtle mb-4 flex h-16 w-16 items-center justify-center rounded-full border">
        <span className="dm-accent-gold h-8 w-8">
          {typeof icon === 'string' ? <span>{icon}</span> : icon}
        </span>
      </div>
      <h3 className="dm-font-display dm-text-lg dm-text-primary mb-2">{title}</h3>
      {description && (
        <p className="dm-text-secondary dm-text-center mb-6 max-w-sm">{description}</p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
}

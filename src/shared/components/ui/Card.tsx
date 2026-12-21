/* ============================================================================
   DungeonMaster — Card (Passo 04/50)
   Container elevado com borda sutil e cabeçalho opcional com ícone RPG.
   ============================================================================ */

import { ReactNode } from 'react';

export interface CardProps {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  className?: string;
  padded?: boolean;
}

export function Card({ children, header, footer, className, padded = true }: CardProps) {
  return (
    <div
      className={[
        'dm-bg-slate dm-border-subtle dm-shadow rounded-md border',
        padded ? 'p-4' : '',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      {header && <div className="mb-3">{header}</div>}
      <div>{children}</div>
      {footer && <div className="dm-border-subtle mt-3 border-t pt-3">{footer}</div>}
    </div>
  );
}

export interface CardHeaderProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
}

export function CardHeader({ title, subtitle, icon, actions }: CardHeaderProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-center gap-2">
        {icon && (
          <span className="dm-accent-gold flex h-5 w-5 items-center justify-center">
            {/* Ícone passado como JSX pelo pai */}
            {typeof icon === 'string' ? <span>{icon}</span> : icon}
          </span>
        )}
        <div>
          <h3 className="dm-font-display dm-text-base dm-text-primary">{title}</h3>
          {subtitle && <p className="dm-text-xs dm-text-muted">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

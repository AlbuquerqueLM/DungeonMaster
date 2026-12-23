/* ============================================================================
   DungeonMaster — RpgEmptyState (Passo 48/50)
   Empty state temático e ilustrado com ícone SVG de grande destaque,
   brilho dourado/arcano sutil, título imersivo, descrição de valor e CTA primário.
   ============================================================================ */

import { ReactNode } from 'react';

export interface RpgEmptyStateProps {
  icon: string; // emoji ou SVG inline
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  accent?: 'gold' | 'crimson' | 'emerald' | 'arcane' | 'slate';
}

export function RpgEmptyState({
  icon,
  title,
  description,
  action,
  className,
  accent = 'gold',
}: RpgEmptyStateProps) {
  const ACCENT_CLASSES: Record<string, string> = {
    gold: 'dm-accent-gold dm-shadow-glow-gold dm-border-gold',
    crimson: 'dm-accent-crimson dm-shadow-glow-crimson dm-border-crimson',
    emerald: 'dm-accent-emerald dm-border-subtle',
    arcane: 'dm-accent-arcane dm-shadow-glow-arcane dm-border-subtle',
    slate: 'dm-text-muted dm-border-subtle',
  };

  return (
    <div
      className={[
        'dm-bg-slate dm-border-subtle dm-shadow rounded-xl border',
        'flex flex-col items-center justify-center gap-4 p-10 text-center md:p-16',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      <div
        className={[
          'dm-bg-elevated dm-border-subtle mb-2 flex h-20 w-20 items-center justify-center rounded-2xl border',
          'transition-all duration-300 hover:scale-105',
          ACCENT_CLASSES[accent],
        ]
          .filter(Boolean)
          .join('')}
      >
        <span
          className={[
            'dm-text-3xl block drop-shadow md:text-4xl',
            ACCENT_CLASSES[accent]?.split(' ')[0] ?? 'dm-accent-gold',
          ]
            .filter(Boolean)
            .join('')}
        >
          {typeof icon === 'string' ? <span>{icon}</span> : icon}
        </span>
      </div>
      <h3
        className={['dm-font-display dm-text-xl dm-text-primary mb-1 md:text-2xl', 'tracking-tight']
          .filter(Boolean)
          .join('')}
      >
        {title}
      </h3>
      {description && (
        <p
          className={[
            'dm-text-secondary dm-text-center mb-4 max-w-md md:mb-6 md:max-w-lg',
            'leading-relaxed',
          ]
            .filter(Boolean)
            .join('')}
        >
          {description}
        </p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
}

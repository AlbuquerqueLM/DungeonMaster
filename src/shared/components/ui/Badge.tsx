/* ============================================================================
   DungeonMaster — Badge (Passo 04/50)
   Etiquetas semânticas para prioridades, dificuldades, status de NPC e condições.
   ============================================================================ */

import { ReactNode } from 'react';

export type BadgeVariant = 'default' | 'gold' | 'crimson' | 'emerald' | 'arcane' | 'slate';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'dm-bg-interactive dm-text-secondary dm-border-subtle border',
  gold: 'dm-bg-gold/10 dm-text-gold dm-border-gold/30 border',
  crimson: 'dm-bg-crimson/10 dm-text-crimson dm-border-crimson/30 border',
  emerald: 'dm-bg-emerald/10 dm-text-emerald dm-border-emerald/30 border',
  arcane: 'dm-bg-arcane/10 dm-text-arcane dm-border-arcane/30 border',
  slate: 'dm-bg-slate dm-text-secondary dm-border-subtle border',
};

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={[
        'dm-text-xs dm-font-mono inline-flex items-center rounded-full px-2 py-0.5 font-medium',
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      {children}
    </span>
  );
}

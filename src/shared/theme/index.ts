/* ============================================================================
   DungeonMaster — Design System Theme (Passo 04/50)
   Exporta tokens CSS e utilitários de tipografia para uso no Tailwind e TS.
   ============================================================================ */

export const DM_TOKENS = {
  // Superfícies
  bgVoid: '#090A0F',
  bgObsidian: '#11131A',
  bgSlate: '#181B24',
  bgElevated: '#212634',
  bgInteractive: '#2B3142',

  // Acentos
  accentGold: '#D4AF37',
  accentGoldHover: '#F59E0B',
  accentCrimson: '#DC2626',
  accentCrimsonHover: '#EF4444',
  accentEmerald: '#10B981',
  accentEmeraldHover: '#34D399',
  accentArcane: '#6366F1',
  accentArcaneHover: '#8B5CF6',

  // Texto
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textInverse: '#090A0F',

  // Bordas
  borderSubtle: 'rgba(148, 163, 184, 0.12)',
  borderStrong: 'rgba(212, 175, 55, 0.35)',
  borderGold: 'rgba(212, 175, 55, 0.6)',
  borderCrimson: 'rgba(220, 38, 38, 0.6)',

  // Sombras
  shadowSm: '0 1px 2px 0 rgb(0 0 0 / 0.5)',
  shadow: '0 4px 6px -1px rgb(0 0 0 / 0.6), 0 2px 4px -2px rgb(0 0 0 / 0.4)',
  shadowLg: '0 10px 15px -3px rgb(0 0 0 / 0.7), 0 4px 6px -4px rgb(0 0 0 / 0.5)',
  shadowGlowGold: '0 0 20px rgba(212, 175, 55, 0.35)',
  shadowGlowCrimson: '0 0 20px rgba(220, 38, 38, 0.35)',
  shadowGlowArcane: '0 0 20px rgba(99, 102, 241, 0.35)',

  // Raio de borda
  radiusSm: '0.375rem',
  radius: '0.5rem',
  radiusMd: '0.75rem',
  radiusLg: '1rem',
  radiusXl: '1.5rem',
  radiusFull: '9999px',

  // Tipografia
  fontDisplay: "'Cinzel', serif",
  fontUi: "'Inter', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
  fontMono: "'JetBrains Mono', 'Fira Code', ui-monospace, monospace",
} as const;

export type DmAccentVariant =
  'default' | 'embossed' | 'glow-gold' | 'glow-crimson' | 'glow-arcane' | 'badge';

export const DM_ACCENT_VARIANTS: Record<DmAccentVariant, string> = {
  default: 'dm-text-secondary dm-border-subtle',
  embossed: 'dm-text-primary dm-border-strong shadow-sm',
  'glow-gold': 'dm-accent-gold dm-border-gold shadow-glow-gold',
  'glow-crimson': 'dm-accent-crimson dm-border-crimson shadow-glow-crimson',
  'glow-arcane': 'dm-accent-arcane dm-border-strong shadow-glow-arcane',
  badge: 'dm-text-primary dm-border-strong bg-dm-bg-interactive',
};

export const DM_ICON_SIZE_PRESETS: Record<string, string> = {
  xs: 'w-3 h-3',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
  xl: 'w-8 h-8',
};

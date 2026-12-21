/* ============================================================================
   DungeonMaster — RpgIcon (Passo 04/50)
   Componente de ícone unificado para todo o Design System.
   Suporta prefixos Iconify (game-icons, tabler, lucide) e SVGs customizados
   de RPG-Awesome armazenados localmente para funcionamento 100% offline.
   ============================================================================ */

import { Icon } from '@iconify/react';
export type RpgIconName = string;
export type RpgIconVariant =
  'default' | 'embossed' | 'glow-gold' | 'glow-crimson' | 'glow-arcane' | 'badge';
export type RpgIconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;

const SIZE_PRESETS: Record<string, string> = {
  xs: 'w-3 h-3',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
  xl: 'w-8 h-8',
};

const VARIANT_CLASSES: Record<RpgIconVariant, string> = {
  default: 'dm-text-secondary',
  embossed: 'dm-text-primary',
  'glow-gold': 'dm-accent-gold drop-shadow-[0_0_6px_rgba(212,175,55,0.6)]',
  'glow-crimson': 'dm-accent-crimson drop-shadow-[0_0_6px_rgba(220,38,38,0.6)]',
  'glow-arcane': 'dm-accent-arcane drop-shadow-[0_0_6px_rgba(99,102,241,0.6)]',
  badge: 'dm-text-primary',
};

export interface RpgIconProps {
  name: RpgIconName;
  variant?: RpgIconVariant;
  size?: RpgIconSize;
  className?: string;
  title?: string;
  spin?: boolean;
}

/**
 * Resolve o caminho local para SVGs customizados de RPG-Awesome.
 * Como @iconify-json/rpg-awesome não existe no registry público, mantemos
 * um catálogo local de SVGs para funcionamento 100% offline.
 */
const RPG_AWESOME_LOCAL_SVGS: Record<string, string> = {
  dragon:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71L12 2z"/><path d="M12 12c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/><path d="M12 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>',
  sword:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71L12 2z"/></svg>',
  shield:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5z"/><path d="M12 12c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>',
  skull:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M11 2C7.69 2 5 4.69 5 8c0 1.61.65 3.04 1.66 4.12l-.75 1.4C5.9 14.29 5 15.86 5 17.5c0 2.48 2.01 4.5 4.5 4.5s4.5-2.02 4.5-4.5c0-1.64-.9-3.21-2.16-3.98l-.74-1.39C14.35 11.04 15 9.61 15 8c0-3.31-2.69-6-6-6zm2.99 13.11c-.41-.21-.77-.54-1.01-.97-.23-.41-.31-.87-.24-1.36l.74-1.39c.04-.07.07-.14.07-.21 0-.3-.13-.56-.31-.74l-1.1-1.1c-.32-.32-.8-.53-1.3-.53s-.98.22-1.3.53L9.31 8.49c-.18-.18-.31-.44-.31-.74 0-.07.03-.14.07-.21l.74-1.39c.07-.49.01-.95-.24-1.36-.24-.43-.6-.76-1.01-.97l-1.58.4C4.21 9.31 3 11.26 3 13.5c0 2.33 1.79 4.27 4.08 4.51v.88c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-.88c2.29-.24 4.08-2.18 4.08-4.51 0-2.24-1.21-4.19-2.91-4.89z"/></svg>',
  potion:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22c-4.97 0-9-4.03-9-9s4.03-9 9-9 9 4.03 9 9-4.03 9-9 9zm0-16c-3.87 0-7 3.13-7 7s3.13 7 7 7 7-3.13 7-7-3.13-7-7-7z"/><path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>',
  spell:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C7.58 2 4 5.58 4 10c0 2.05.77 3.88 1.99 5.27l-1.42 1.42C2.93 17.37 2 18.81 2 20.5 2 21.88 3.12 23 4.5 23h3c.34 0 .66-.24.78-.6L9.5 17.3c.3-.52.49-1.12.49-1.78 0-1.38-1.12-2.5-2.5-2.5s-2.5 1.12-2.5 2.5V20.5c0-.37.33-.67.71-.68l1.4-1.4C6.12 18.96 7 17.13 7 15c0-2.76 2.24-5 5-5s5 2.24 5 5c0 2.13-.88 3.96-2.29 5.29l1.4 1.4c.38.01.71.31.71.68v.5c0 .37.33.67.71.68h3c1.38 0 2.5-1.12 2.5-2.5s-1.12-2.5-2.5-2.5c0-.66-.19-1.26-.49-1.78l4.21-4.21c.12-.36.18-.73.18-1.12 0-4.42-3.58-8-8-8z"/></svg>',
  map: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 3l-.16.03L15 5.1 9 3 3 5v18l2.5-1.9L15 19.9l5.5 1.9V5z"/></svg>',
  'crossed-swords':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l-1.41 2.83L9.17 15H6.5l2.62 5.24L12 17l2.88-5.76L17.5 15H14.83l-1.41-2.83L12 11 9.59 7.17 12 2z"/></svg>',
  heart:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
  'dice-d20':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L3 7l9 9 9-9z"/></svg>',
  users:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3"/><path d="M6 21v-2a6 6 0 0 1 12 0v2"/></svg>',
  target:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z"/></svg>',
  'alert-triangle':
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M1 21h22L12 2z"/><path d="M12 17l1-4H11l1 4z"/><path d="M11 18h2v2h-2z"/></svg>',
  check:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.2l-3.5-3.5-1.4 1.4 4.9 4.9 11-11-1.4-1.4-9.6 9.6z"/></svg>',
  close:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
};

function isIconifyName(name: string): boolean {
  return name.includes(':');
}

export function RpgIcon({
  name,
  variant = 'default',
  size = 'md',
  className,
  title,
  spin,
}: RpgIconProps) {
  const sizeClass =
    typeof size === 'number'
      ? `w-[${size}px] h-[${size}px]`
      : (SIZE_PRESETS[size] ?? SIZE_PRESETS.md);

  const variantClass = VARIANT_CLASSES[variant];
  const spinClass = spin ? 'animate-spin' : '';

  // Se for SVG custom local (sem prefixo Iconify), renderiza inline
  if (!isIconifyName(name)) {
    const localSvg = RPG_AWESOME_LOCAL_SVGS[name];
    if (localSvg) {
      return (
        <span
          className={`inline-block ${sizeClass} ${variantClass} ${spinClass} ${className ?? ''}`}
          title={title}
          aria-label={title}
        >
          <div className="h-full w-full" dangerouslySetInnerHTML={{ __html: localSvg }} />
        </span>
      );
    }
    // Fallback: tenta como ícone Iconify sem prefixo (assume lucide)
    return (
      <Icon
        icon={`lucide:${name}`}
        className={`${sizeClass} ${variantClass} ${spinClass} ${className ?? ''}`}
      />
    );
  }

  return (
    <Icon icon={name} className={`${sizeClass} ${variantClass} ${spinClass} ${className ?? ''}`} />
  );
}

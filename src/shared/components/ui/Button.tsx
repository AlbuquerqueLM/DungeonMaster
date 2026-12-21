/* ============================================================================
   DungeonMaster — Button (Passo 04/50)
   Botão atômico com variantes temáticas, estado de loading e suporte a ícones.
   ============================================================================ */

import { forwardRef } from 'react';

export type ButtonVariant =
  'primary-gold' | 'secondary-slate' | 'danger-crimson' | 'ghost' | 'outline';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: string;
  rightIcon?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  'primary-gold':
    'dm-bg-accent-gold dm-text-inverse hover:dm-bg-accent-gold-hover dm-border-gold active:scale-[0.98]',
  'secondary-slate':
    'dm-bg-interactive dm-text-primary dm-border-strong hover:dm-bg-elevated active:scale-[0.98]',
  'danger-crimson':
    'dm-bg-accent-crimson dm-text-inverse hover:dm-bg-accent-crimson-hover dm-border-crimson active:scale-[0.98]',
  ghost: 'dm-text-secondary hover:dm-text-primary hover:dm-bg-elevated active:scale-[0.98]',
  outline:
    'dm-border-strong dm-text-secondary hover:dm-border-gold hover:dm-text-primary active:scale-[0.98]',
};

const SIZE_CLASSES: Record<string, string> = {
  sm: 'px-3 py-1.5 dm-text-xs',
  md: 'px-4 py-2 dm-text-sm',
  lg: 'px-6 py-3 dm-text-base',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary-gold',
      size = 'md',
      loading,
      leftIcon,
      rightIcon,
      className,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={[
          'inline-flex items-center justify-center rounded-md font-medium transition-all duration-150',
          'dm-font-ui dm-border',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          isDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
          className,
        ]
          .filter(Boolean)
          .join('')}
        {...props}
      >
        {loading ? (
          <span className="relative flex items-center">
            <span className="mr-2 block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            <span>Carregando...</span>
          </span>
        ) : null}
        {leftIcon && !loading && (
          <span className="mr-2 flex items-center">
            {/* Usando span para não importar RpgIcon aqui e evitar ciclo; o pai pode passar JSX */}
            {typeof leftIcon === 'string' ? (
              <span className="dm-text-current">{leftIcon}</span>
            ) : (
              leftIcon
            )}
          </span>
        )}
        {children}
        {rightIcon && !loading && (
          <span className="ml-2 flex items-center">
            {typeof rightIcon === 'string' ? (
              <span className="dm-text-current">{rightIcon}</span>
            ) : (
              rightIcon
            )}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

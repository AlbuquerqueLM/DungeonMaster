/* ============================================================================
   DungeonMaster — Input (Passo 04/50)
   Campo de texto com validação visual, suporte a sufixos/prefixos.
   ============================================================================ */

import { forwardRef } from 'react';

export type InputVariant = 'default' | 'error' | 'success';

export type InputProps = {
  variant?: InputVariant;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  errorText?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>;

const VARIANT_CLASSES: Record<InputVariant, string> = {
  default: 'dm-border-subtle focus:dm-border-gold focus:ring-gold/20',
  error: 'dm-border-crimson focus:dm-border-crimson focus:ring-crimson/20',
  success: 'dm-border-emerald focus:dm-border-emerald focus:ring-emerald/20',
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ variant = 'default', prefix, suffix, errorText, className, ...props }, ref) => {
    const hasError = errorText && variant !== 'success';

    return (
      <div className="relative w-full">
        {prefix && (
          <span className="dm-text-muted absolute left-3 top-1/2 z-10 -mt-1.5">{prefix}</span>
        )}
        <input
          ref={ref}
          className={[
            'dm-bg-interactive dm-text-primary w-full rounded-md px-4 py-2.5',
            'dm-font-ui dm-border transition-colors duration-150',
            'focus:outline-none focus:ring-1',
            prefix ? 'pl-10' : 'pl-4',
            suffix ? 'pr-10' : 'pr-4',
            VARIANT_CLASSES[variant],
            className,
          ]
            .filter(Boolean)
            .join('')}
          {...props}
        />
        {suffix && (
          <span className="dm-text-muted absolute right-3 top-1/2 z-10 -mt-1.5">{suffix}</span>
        )}
        {hasError && errorText && (
          <p className="dm-text-xs dm-accent-crimson dm-font-mono mt-1">{errorText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

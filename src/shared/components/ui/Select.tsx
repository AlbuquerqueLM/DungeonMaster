/* ============================================================================
   DungeonMaster — Select (Passo 04/50)
   Seletor com estilo consistente aos demais campos de formulário.
   ============================================================================ */

import { forwardRef } from 'react';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  errorText?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ errorText, className, ...props }, ref) => {
    const hasError = Boolean(errorText);

    return (
      <div className="relative w-full">
        <select
          ref={ref}
          className={[
            'dm-bg-interactive dm-text-primary w-full rounded-md px-4 py-2.5',
            'dm-font-ui dm-border transition-colors duration-150',
            'focus:dm-border-gold focus:ring-gold/20 focus:outline-none focus:ring-1',
            hasError
              ? 'dm-border-crimson focus:dm-border-crimson focus:ring-crimson/20'
              : 'dm-border-subtle',
            'bg-right-2.5 center appearance-none bg-no-repeat',
            className,
          ]
            .filter(Boolean)
            .join('')}
          {...props}
        />
        <span className="dm-text-muted pointer-events-none absolute right-3 top-1/2 z-10 -mt-1.5">
          ▾
        </span>
        {hasError && errorText && (
          <p className="dm-text-xs dm-accent-crimson dm-font-mono mt-1">{errorText}</p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';

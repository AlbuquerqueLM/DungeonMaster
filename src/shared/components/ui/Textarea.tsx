/* ============================================================================
   DungeonMaster — Textarea (Passo 04/50)
   Área de texto com validação visual e contração/expansão automática opcional.
   ============================================================================ */

import { forwardRef } from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  errorText?: string;
  rows?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ errorText, rows = 4, className, ...props }, ref) => {
    const hasError = Boolean(errorText);

    return (
      <div className="relative w-full">
        <textarea
          ref={ref}
          rows={rows}
          className={[
            'dm-bg-interactive dm-text-primary w-full rounded-md px-4 py-2.5',
            'dm-font-ui dm-border transition-colors duration-150',
            'focus:dm-border-gold focus:ring-gold/20 focus:outline-none focus:ring-1',
            hasError
              ? 'dm-border-crimson focus:dm-border-crimson focus:ring-crimson/20'
              : 'dm-border-subtle',
            className,
          ]
            .filter(Boolean)
            .join('')}
          {...props}
        />
        {hasError && errorText && (
          <p className="dm-text-xs dm-accent-crimson dm-font-mono mt-1">{errorText}</p>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

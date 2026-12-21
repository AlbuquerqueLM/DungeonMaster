/* ============================================================================
   DungeonMaster — NumberStepper (Passo 04/50)
   Controle numérico rápido com +/- — essencial para PV, XP e deslocamento.
   ============================================================================ */

import { useState, useCallback } from 'react';

export interface NumberStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  disabled?: boolean;
}

export function NumberStepper({
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  label,
  disabled,
}: NumberStepperProps) {
  const [internalValue, setInternalValue] = useState(value);

  const increment = useCallback(() => {
    const next = Math.min(internalValue + step, max);
    setInternalValue(next);
    onChange(next);
  }, [internalValue, step, max, onChange]);

  const decrement = useCallback(() => {
    const next = Math.max(internalValue - step, min);
    setInternalValue(next);
    onChange(next);
  }, [internalValue, step, min, onChange]);

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      if (raw === '') return;
      const parsed = Number(raw);
      if (Number.isNaN(parsed)) return;
      const clamped = Math.min(Math.max(parsed, min), max);
      setInternalValue(clamped);
      onChange(clamped);
    },
    [min, max, onChange]
  );

  return (
    <div className="dm-bg-interactive dm-border-subtle flex w-fit items-center gap-2 rounded-md border p-1.5">
      {label && (
        <span className="dm-text-xs dm-text-muted dm-font-mono whitespace-nowrap">{label}</span>
      )}
      <button
        onClick={decrement}
        disabled={disabled || internalValue <= min}
        className="dm-text-secondary hover:dm-text-primary hover:dm-bg-elevated dm-border-subtle dm-bg-obsidian flex h-6 w-6 items-center justify-center rounded-sm border p-1 transition-colors"
        aria-label="Diminuir"
      >
        −
      </button>
      <input
        type="number"
        value={internalValue}
        onChange={handleInput}
        disabled={disabled}
        className="dm-bg-obsidian dm-text-primary dm-border-0 dm-font-mono w-16 rounded-sm px-2 py-1 text-center focus:outline-none"
        readOnly
      />
      <button
        onClick={increment}
        disabled={disabled || internalValue >= max}
        className="dm-text-secondary hover:dm-text-primary hover:dm-bg-elevated dm-border-subtle dm-bg-obsidian flex h-6 w-6 items-center justify-center rounded-sm border p-1 transition-colors"
        aria-label="Aumentar"
      >
        +
      </button>
    </div>
  );
}

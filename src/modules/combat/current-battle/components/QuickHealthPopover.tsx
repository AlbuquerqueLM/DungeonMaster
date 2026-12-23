/* ============================================================================
   DungeonMaster — QuickHealthPopover (Passo 28/50)
   HUD de ação rápida de dano e cura para a Batalha Atual.
   Exibe ao clicar em um token ou pressionar atalho (D/H).
   ============================================================================ */

import { useRef, useState, useEffect } from 'react';
import { Button, Panel } from '@shared/components/ui';
import {
  Combatant,
  HealthMutationType,
  HEALTH_MUTATION_TYPES,
  DamageType,
  DAMAGE_TYPES,
} from '../types';

interface QuickHealthPopoverProps {
  open: boolean;
  combatants: Combatant[];
  selectedCombatantIds: string[];
  onApply: (
    combatantIds: string[],
    mutationType: HealthMutationType,
    amount: number,
    damageType: DamageType | null,
    isCritical: boolean
  ) => void;
  onClose: () => void;
  campaignSystemType?: string;
}

const QUICK_AMOUNTS = [1, 2, 5, 10, 15, 20];

export function QuickHealthPopover({
  open,
  combatants,
  selectedCombatantIds,
  onApply,
  onClose,
  campaignSystemType = 'ADD_2E',
}: QuickHealthPopoverProps) {
  const [mutationType, setMutationType] = useState<HealthMutationType>('DAMAGE');
  const [amount, setAmount] = useState(0);
  const [damageType, setDamageType] = useState<DamageType | null>('BASHING');
  const [isCritical, setIsCritical] = useState(false);
  const amountInputRef = useRef<HTMLInputElement>(null);

  const isHuntersHunted = campaignSystemType === 'HUNTERS_HUNTED';

  const selectedCount = selectedCombatantIds.length;
  const selectedCombatants = combatants.filter((c) => selectedCombatantIds.includes(c.id));

  const totalHp = selectedCombatants.reduce((sum, c) => sum + c.hp, 0);
  const totalMaxHp = selectedCombatants.reduce((sum, c) => sum + c.max_hp, 0);
  const avgHpPercent = totalMaxHp > 0 ? Math.round((totalHp / totalMaxHp) * 100) : 0;

  useEffect(() => {
    if (open && amountInputRef.current) {
      amountInputRef.current.focus();
      amountInputRef.current.select();
    }
  }, [open]);

  const handleApply = () => {
    const amt = Math.abs(amount);
    if (amt === 0) return;
    onApply(selectedCombatantIds, mutationType, amt, damageType, isCritical);
    onClose();
  };

  const handleQuickAmount = (val: number) => {
    setAmount(val);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleApply();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!open) return null;

  return (
    <Panel className="bg-dm-elevated fixed left-1/2 top-1/2 z-[100] w-64 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-dm-border-strong p-4 shadow-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-dm-primary text-sm font-semibold">
          {isHuntersHunted ? 'Aplicar Dano/Cura' : 'Aplicar Dano/Cura'}
        </h3>
        <button onClick={onClose} className="hover:text-dm-primary text-xs text-dm-muted">
          ✕
        </button>
      </div>

      {/* Seleção de combatentes */}
      <div className="mb-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs text-dm-muted">Combatentes</span>
          <span className="text-dm-primary font-mono text-xs">
            {selectedCount} selecionado{selectedCount > 1 ? 's' : ''}
          </span>
        </div>
        <div className="h-8 overflow-y-auto rounded border border-dm-border-subtle bg-dm-bg-interactive p-1 text-xs">
          {selectedCombatants.map((c) => (
            <div
              key={c.id}
              className="flex cursor-pointer items-center gap-1 rounded px-1 py-0.5 hover:bg-dm-bg-slate"
            >
              <div
                className={`h-2 w-2 rounded-full ${
                  c.faction === 'PARTY'
                    ? 'bg-emerald-500'
                    : c.faction === 'ALLY'
                      ? 'bg-blue-500'
                      : c.faction === 'ENEMY'
                        ? 'bg-crimson-500'
                        : 'bg-amber-500'
                }`}
              />
              <span className="truncate">{c.name}</span>
              <span className="ml-auto text-[10px] text-dm-muted">
                {c.hp}/{c.max_hp}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Tipo de mutação */}
      <div className="mb-3">
        <label className="mb-1 block text-xs text-dm-muted">Tipo</label>
        <div className="flex gap-1">
          {Object.entries(HEALTH_MUTATION_TYPES).map(([key, info]) => (
            <button
              key={key}
              onClick={() => setMutationType(key as HealthMutationType)}
              className={`rounded border px-2 py-1 text-xs ${
                mutationType === key
                  ? 'text-dm-primary border-dm-accent-gold bg-dm-accent-gold'
                  : 'hover:border-dm-accent-gold/50 border-dm-border-subtle bg-dm-bg-interactive text-dm-muted'
              }`}
            >
              {info.label}
            </button>
          ))}
        </div>
      </div>

      {/* Valor */}
      <div className="mb-3">
        <label className="mb-1 block text-xs text-dm-muted">Valor</label>
        <div className="flex items-center gap-1">
          <input
            ref={amountInputRef}
            type="number"
            value={amount}
            onChange={(e) => setAmount(Math.abs(parseInt(e.target.value) || 0))}
            onKeyDown={handleKeyDown}
            className="text-dm-primary w-16 rounded border border-dm-border bg-dm-bg-interactive px-2 py-1 text-center text-xs focus:border-dm-accent-gold focus:outline-none"
            min="0"
          />
          <div className="flex flex-col gap-0.5">
            {QUICK_AMOUNTS.slice(0, 3).map((val) => (
              <button
                key={val}
                onClick={() => handleQuickAmount(val)}
                className={`rounded border px-1.5 py-0.5 text-[10px] ${
                  amount === val
                    ? 'bg-dm-accent-gold/20 border-dm-accent-gold'
                    : 'border-dm-border-subtle bg-dm-bg-interactive'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-0.5">
            {QUICK_AMOUNTS.slice(3).map((val) => (
              <button
                key={val}
                onClick={() => handleQuickAmount(val)}
                className={`rounded border px-1.5 py-0.5 text-[10px] ${
                  amount === val
                    ? 'bg-dm-accent-gold/20 border-dm-accent-gold'
                    : 'border-dm-border-subtle bg-dm-bg-interactive'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tipo de dano (apenas HUNTERS_HUNTED) */}
      {isHuntersHunted && (
        <div className="mb-3">
          <label className="mb-1 block text-xs text-dm-muted">Tipo de Dano</label>
          <div className="flex gap-1">
            {Object.entries(DAMAGE_TYPES).map(([key, info]) => (
              <button
                key={key}
                onClick={() => setDamageType(key as DamageType)}
                className={`rounded border px-2 py-1 text-[10px] ${
                  damageType === key
                    ? 'text-dm-primary border-dm-accent-gold bg-dm-accent-gold'
                    : 'hover:border-dm-accent-gold/50 border-dm-border-subtle bg-dm-bg-interactive text-dm-muted'
                }`}
              >
                {info.symbol}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Crítico (apenas dano) */}
      {mutationType === 'DAMAGE' && (
        <div className="mb-3 flex items-center gap-2">
          <input
            id="critical"
            type="checkbox"
            checked={isCritical}
            onChange={(e) => setIsCritical(e.target.checked)}
            className="h-4 w-4 rounded border-dm-border bg-dm-bg-interactive text-dm-accent-gold focus:ring-dm-accent-gold"
          />
          <label htmlFor="critical" className="cursor-pointer text-xs text-dm-muted">
            Crítico (×2)
          </label>
        </div>
      )}

      {/* Resumo do HP */}
      <div className="mb-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs text-dm-muted">PV Atual</span>
          <span className="text-dm-primary font-mono text-xs">
            {totalHp}/{totalMaxHp}
          </span>
        </div>
        <div className="h-2 w-full rounded border border-dm-border-subtle bg-dm-bg-interactive">
          <div
            className={`h-full rounded ${
              avgHpPercent > 50
                ? 'bg-emerald-500'
                : avgHpPercent > 25
                  ? 'bg-amber-500'
                  : 'bg-crimson-500'
            }`}
            style={{ width: `${Math.max(0, Math.min(100, avgHpPercent))}%` }}
          />
        </div>
        <div className="mt-0.5 flex justify-between text-[10px] text-dm-muted">
          <span>0%</span>
          <span>{avgHpPercent}%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Botões de ação */}
      <div className="flex gap-2 border-t border-dm-border-subtle pt-3">
        <Button variant="outline" size="sm" onClick={onClose} className="flex-1">
          Cancelar
        </Button>
        <Button
          variant="primary-gold"
          size="sm"
          onClick={handleApply}
          disabled={amount === 0}
          className="flex-1"
        >
          Aplicar
        </Button>
      </div>
    </Panel>
  );
}

export default QuickHealthPopover;

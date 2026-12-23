/* ============================================================================
   DungeonMaster — DiceRollerWidget (Passo 40/50)
   Widget de rolagem de dados reutilizável para integração em fichas,
   combate e outras telas do DungeonMaster.
   ============================================================================ */

import { useState } from 'react';
import { useDiceRollerStore } from '../store';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import type { DiceRollResultDto } from '../types';

interface DiceRollerWidgetProps {
  /** Expressão inicial de dados (ex: "1d20+5") */
  defaultExpression?: string;
  /** Sistema de RPG para avaliação */
  systemType?: string;
  /** Nome do roloador */
  rollerName?: string;
  /** Se verdadeiro, esconde o botão de rolagem (apenas exibe resultado) */
  displayOnly?: boolean;
  /** Callback quando uma rolagem é concluída */
  onRollResult?: (result: DiceRollResultDto) => void;
  /** Classes CSS personalizadas para o container */
  className?: string;
}

export function DiceRollerWidget({
  defaultExpression = '1d20',
  systemType = 'ADD_2E',
  rollerName = 'Jogador',
  displayOnly = false,
  onRollResult,
  className,
}: DiceRollerWidgetProps) {
  const { rollDice, lastRoll, isRolling } = useDiceRollerStore((s) => ({
    rollDice: s.rollDice,
    lastRoll: s.lastRoll,
    isRolling: s.isRolling,
  }));

  const [expression, setExpression] = useState(defaultExpression);
  const [isRollingLocal, setIsRollingLocal] = useState(false);

  const handleRoll = async () => {
    if (!expression.trim()) return;
    setIsRollingLocal(true);
    try {
      await rollDice({
        expression,
        system_type: systemType,
        difficulty: undefined,
        is_specialized: false,
        broadcast_to_live: false,
        battle_id: undefined,
        combatant_id: undefined,
        roller_name: rollerName,
      });
      // Após rolar, o store já foi atualizado com lastRoll
      const rolled = useDiceRollerStore.getState().lastRoll;
      if (rolled) {
        onRollResult?.(rolled);
      }
    } finally {
      setIsRollingLocal(false);
    }
  };

  return (
    <div className={`flex flex-col gap-2 ${className ?? ''}`}>
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Input
            type="text"
            value={expression}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setExpression(e.target.value)}
            placeholder="Ex: 1d20+5"
            className="flex-1 rounded border border-[#2d2d3a] bg-[#0a0a0a] px-3 py-1.5 text-xs focus:border-[#d4af3a] focus:ring-[#d4af3a]/30"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleRoll}
            disabled={isRolling || isRollingLocal || displayOnly}
            leftIcon="🎲"
          >
            Rolar
          </Button>
        </div>

        {lastRoll && (
          <div className="mt-2 flex items-center justify-between rounded border border-[#2d2d3a] bg-[#1a1a1e] p-2">
            <div className="flex items-center gap-2">
              <span className="truncate text-xs text-dm-muted">{lastRoll.expression}</span>
              <span className="text-xs text-dm-muted">
                {lastRoll.rolls.map((r) => r.rolled_value).join(' + ')}
              </span>
            </div>
            <span
              className={`text-sm font-bold ${lastRoll.is_critical_success ? 'text-[#d4af3a]' : lastRoll.is_critical_failure ? 'text-[#dc2626]' : 'text-dm-primary'}`}
            >
              {lastRoll.total}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default DiceRollerWidget;

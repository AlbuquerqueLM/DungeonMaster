/* ============================================================================
   DungeonMaster — GlobalDiceRollerWidget (Passo 40/50)
   Widget flutuante retrátil ancorado no canto inferior direito do AppShell.
   Permite rolagem de dados com efeitos visuais, histórico da sessão e
   projeção opcional para os jogadores no Modo Live.
   ============================================================================ */

import { useState } from 'react';
import { useDiceRollerStore } from '../store';

import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import { Badge } from '@shared/components/ui/Badge';

export function GlobalDiceRollerWidget() {
  const { lastRoll, isRolling, error, rollDice, clearHistory } = useDiceRollerStore((s) => ({
    lastRoll: s.lastRoll,
    isRolling: s.isRolling,
    error: s.error,
    rollDice: s.rollDice,
    clearHistory: s.clearHistory,
  }));

  const [expanded, setExpanded] = useState(false);
  const [expression, setExpression] = useState('1d20');
  const [broadcastToLive, setBroadcastToLive] = useState(false);
  const [showingResult, setShowingResult] = useState(false);

  const handleRoll = async () => {
    if (!expression.trim()) return;

    await rollDice({
      expression,
      system_type: 'ADD_2E',
      difficulty: undefined,
      is_specialized: false,
      broadcast_to_live: broadcastToLive,
      battle_id: undefined,
      combatant_id: undefined,
      roller_name: 'Narrador',
    });
    setExpanded(true);
    setShowingResult(true);
  };

  const handleQuickRoll = (expr: string) => {
    setExpression(expr);
    void rollDice({
      expression: expr,
      system_type: 'ADD_2E',
      difficulty: undefined,
      is_specialized: false,
      broadcast_to_live: broadcastToLive,
      battle_id: undefined,
      combatant_id: undefined,
      roller_name: 'Narrador',
    });
    setExpanded(true);
    setShowingResult(true);
  };

  const lastRollTotal = lastRoll?.total ?? 0;

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[200] flex flex-col items-end gap-2">
      {/* Widget flutuante */}
      <div className="pointer-events-auto z-[201] flex flex-col items-end gap-2">
        {/* Botão de abrir/fechar (pílula compacta quando colapsado) */}
        {!expanded && (
          <button
            onClick={() => setExpanded(true)}
            className="flex items-center gap-2 rounded-full border border-[#d4af3a] bg-[#1a1a1a] px-4 py-2 shadow-[0_0_20px_rgba(212,175,58,0.4)] transition-all hover:bg-[#2a241e]"
          >
            <RpgIcon
              name="game-icons:dice-twenty-faces-twenty"
              size={20}
              className="animate-pulse text-[#d4af3a]"
            />
            <span className="text-xs font-bold text-[#d4af3a]">Dados</span>
            {lastRoll && (
              <Badge variant="emerald" className="ml-1 text-[10px]">
                {lastRollTotal}
              </Badge>
            )}
          </button>
        )}

        {/* Painel expandido */}
        {expanded && (
          <div className="flex w-80 flex-col gap-3 rounded-xl border border-[#2d2d3a] bg-[#1a1a1e] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-dm-primary flex items-center gap-1 text-sm font-bold">
                <RpgIcon
                  name="game-icons:dice-twenty-faces-twenty"
                  size={16}
                  className="text-[#d4af3a]"
                />
                Dados
              </h3>
              <button
                onClick={() => setExpanded(false)}
                className="hover:text-dm-primary rounded p-1 text-dm-muted hover:bg-[#2d2d3a]"
              >
                ✕
              </button>
            </div>

            {/* Input de fórmula */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wider text-dm-muted">
                Fórmula de dados
              </label>
              <div className="relative">
                <Input
                  type="text"
                  value={expression}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setExpression(e.target.value)
                  }
                  placeholder="Ex: 2d20+5, 4d6dl1, 1d100"
                  className="text-dm-primary w-full rounded border border-[#2d2d3a] bg-[#0a0a0a] px-3 py-2 text-xs focus:border-[#d4af3a] focus:ring-[#d4af3a]/30"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRoll}
                  disabled={isRolling}
                  className="absolute right-1 top-1/2 -translate-y-1/2 px-2 text-xs"
                >
                  Rolar
                </Button>
              </div>
            </div>

            {/* Presets rápidos */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wider text-dm-muted">Rápidos</label>
              <div className="flex flex-wrap gap-1">
                {[
                  { label: 'd4', expr: '1d4' },
                  { label: 'd6', expr: '1d6' },
                  { label: 'd8', expr: '1d8' },
                  { label: 'd10', expr: '1d10' },
                  { label: 'd12', expr: '1d12' },
                  { label: 'd20', expr: '1d20' },
                  { label: 'd100', expr: '1d100' },
                  { label: '3d6', expr: '3d6' },
                  { label: '2d20+5', expr: '2d20+5' },
                ].map((preset) => (
                  <button
                    key={preset.expr}
                    onClick={() => handleQuickRoll(preset.expr)}
                    className="hover:text-dm-primary flex items-center gap-1 rounded border border-[#2d2d3a] bg-[#0a0a0a] px-2 py-1 text-xs text-dm-muted transition-colors hover:border-[#d4af3a]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Opções */}
            <div className="flex items-center gap-3 border-t border-[#2d2d3a] pt-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={broadcastToLive}
                  onChange={(e) => setBroadcastToLive(e.target.checked)}
                  className="rounded border-dm-border bg-[#0a0a0a] text-dm-accent-gold focus:ring-dm-accent-gold"
                />
                <label className="cursor-pointer text-xs text-dm-muted">Transmitir na Live</label>
              </div>
            </div>

            {/* Botões de ação */}
            <div className="mt-3 flex gap-2">
              <Button variant="outline" size="sm" onClick={clearHistory}>
                Limpar Histórico
              </Button>
              <Button variant="primary-gold" size="sm" onClick={() => setExpanded(false)}>
                Fechar
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Overlay de resultado quando rolando */}
      {showingResult && lastRoll && (
        <div
          className={`pointer-events-none fixed inset-0 z-[250] flex items-center justify-center ${
            showingResult
              ? 'opacity-100 transition-opacity duration-300'
              : 'opacity-0 transition-opacity duration-300'
          }`}
        >
          <div
            className={`flex flex-col items-center gap-4 rounded-2xl border border-[#2d2d3a] p-6 shadow-2xl ${
              lastRoll.is_critical_success
                ? 'border-[#d4af3a] bg-[#1a1a1e] shadow-[0_0_30px_rgba(212,175,58,0.4)]'
                : lastRoll.is_critical_failure
                  ? 'border-[#dc2626] bg-[#1a1a1a] shadow-[0_0_30px_rgba(220,38,38,0.4)]'
                  : 'border-[#2d2d3a] bg-[#1a1a1e] shadow-[0_0_30px_rgba(0,0,0,0.8)]'
            }`}
          >
            <div className="flex flex-col items-center text-center">
              <div
                className={`mb-2 text-8xl font-bold ${
                  lastRoll.is_critical_success
                    ? 'text-[#d4af3a]'
                    : lastRoll.is_critical_failure
                      ? 'text-[#dc2626]'
                      : 'text-dm-primary'
                }`}
              >
                {lastRoll.total}
              </div>
              <span className="text-sm text-dm-muted">{lastRoll.expression}</span>
              <div className="mt-2 flex gap-2">
                {lastRoll.rolls.map((r, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-1 rounded px-2 py-1 ${
                      r.is_critical
                        ? 'border-[#d4af3a]/50 bg-[#d4af3a]/20 text-[#d4af3a]'
                        : r.is_fumble
                          ? 'border-[#dc2626]/50 bg-[#dc2626]/20 text-[#dc2626]'
                          : 'border-[#2d2d3a] bg-[#0a0a0a] text-dm-muted'
                    }`}
                  >
                    {r.rolled_value}
                  </div>
                ))}
              </div>
              {lastRoll.modifier_sum !== 0 && (
                <span className="mt-1 text-xs text-dm-muted">
                  {lastRoll.modifier_sum > 0 ? '+' : ''}
                  {lastRoll.modifier_sum}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Overlay de erro */}
      {error && (
        <div className="fixed bottom-6 right-6 z-[250] flex items-end">
          <div className="rounded border border-[#dc2626] bg-[#1a1a1a] p-3 shadow-2xl">
            <div className="flex items-center gap-2">
              <RpgIcon name="game-icons:alert" size={16} className="text-[#dc2626]" />
              <span className="text-xs text-dm-accent-crimson">{error}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GlobalDiceRollerWidget;

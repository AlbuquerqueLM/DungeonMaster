/* ============================================================================
   DungeonMaster — TurnMovementBanner (Passo 38/50 — Live Client)
   Banner luminoso dourado exibido quando é o turno do personagem do jogador,
   mostrando o deslocamento restante e permitindo arrastar o token.
   ============================================================================ */

import type { TurnMovementBudgetDto } from '../types';

interface TurnMovementBannerProps {
  budget: TurnMovementBudgetDto;
  onRemove: () => void;
}

export function TurnMovementBanner({ budget, onRemove }: TurnMovementBannerProps) {
  const remaining = budget.max_movement_per_turn - budget.movement_used_in_turn;
  const pct = Math.max(0, (remaining / budget.max_movement_per_turn) * 100);

  return (
    <div className="pointer-events-auto fixed left-1/2 top-4 z-[200] flex -translate-x-1/2 flex-col items-center gap-2">
      <div className="flex items-center gap-2 rounded-full border border-[#d4af3a] bg-[#1a1a1a] px-4 py-2 shadow-[0_0_20px_rgba(212,175,58,0.4)]">
        <div className="h-2 w-2 animate-pulse rounded-full bg-[#d4af3a]" />
        <span className="text-xs font-bold uppercase tracking-wider text-[#f5f5dc]">
          É o SEU TURNO!
        </span>
        <button
          onClick={onRemove}
          className="rounded border border-[#33415a] px-2 py-1 text-[10px] text-dm-accent-crimson transition-colors hover:bg-[#33415a]/50"
        >
          ✕
        </button>
      </div>
      <div className="h-2 w-64 overflow-hidden rounded-full border border-[#2d2d3a] bg-[#0a0a0a]">
        <div
          className="h-full bg-gradient-to-r from-[#d4af3a] to-[#b8860b] transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex w-64 justify-between px-1">
        <span className="text-[10px] text-dm-muted">
          Usado: {budget.movement_used_in_turn.toFixed(1)}
        </span>
        <span className="font-mono text-[10px] text-[#d4af3a]">
          Restante: {remaining.toFixed(1)}
        </span>
      </div>
    </div>
  );
}

export default TurnMovementBanner;

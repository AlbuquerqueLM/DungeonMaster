/* ============================================================================
   DungeonMaster — TokenMovementController (Passo 38/50 — Live Client)
   Controle de arrasto interativo do token do jogador durante o próprio turno,
   com preview em tempo real da distância e bloqueio visual se exceder o limite
   de deslocamento configurado pelo narrador.
   ============================================================================ */

import { useCallback, useState } from 'react';
import { LiveSocket } from '../socket';
import type { TurnMovementBudgetDto } from '../types';

interface TokenMovementControllerProps {
  budget: TurnMovementBudgetDto;
  onRemove: () => void;
}

export function TokenMovementController({ budget, onRemove }: TokenMovementControllerProps) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [previewDistance, setPreviewDistance] = useState(0);
  const [exceedsLimit, setExceedsLimit] = useState(false);
  const [socket] = useState<LiveSocket | null>(null);

  const remaining = budget.max_movement_per_turn - budget.movement_used_in_turn;

  const handleMove = useCallback(
    (dx: number, dy: number) => {
      const distance = Math.sqrt(dx * dx + dy * dy);
      setPreviewDistance(distance);
      setExceedsLimit(distance > remaining);
      setPosition((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
    },
    [remaining]
  );

  const handleDrop = useCallback(() => {
    if (!socket || exceedsLimit) return;
    socket.sendRequestMoveToken(
      'battle-active', // battle_id — seria obtido do estado da sessão
      'combatant-player', // combatant_id — seria obtido do estado da sessão
      position.x,
      position.y
    );
    setIsDragging(false);
    setPreviewDistance(0);
    setExceedsLimit(false);
  }, [socket, position, exceedsLimit]);

  return (
    <div className="pointer-events-auto fixed left-1/2 top-20 z-[200] flex -translate-x-1/2 flex-col items-center gap-2">
      <div className="rounded-full border border-[#d4af3a] bg-[#1a1a1a] px-4 py-2 shadow-[0_0_20px_rgba(212,175,58,0.4)]">
        <span className="text-xs font-bold uppercase tracking-wider text-[#f5f5dc]">
          Mova seu Token
        </span>
      </div>

      {/* Área de arrasto do token */}
      <div
        className="relative h-48 w-48 rounded-full border-2 border-dashed border-[#33415a] bg-[#0a0a0a] shadow-2xl"
        onMouseDown={(e) => {
          setIsDragging(true);
          const rect = e.currentTarget.getBoundingClientRect();
          const startX = e.clientX - rect.left - rect.width / 2;
          const startY = e.clientY - rect.top - rect.height / 2;
          setPosition({ x: startX, y: startY });

          const handleMouseMove = (ev: MouseEvent) => {
            if (!isDragging) return;
            const dx = ev.clientX - rect.left - rect.width / 2 - startX;
            const dy = ev.clientY - rect.top - rect.height / 2 - startY;
            handleMove(dx, dy);
          };

          const handleMouseUp = () => {
            setIsDragging(false);
            handleDrop();
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
          };

          window.addEventListener('mousemove', handleMouseMove);
          window.addEventListener('mouseup', handleMouseUp);
        }}
      >
        {/* Token do jogador */}
        <div
          className={`absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 transition-transform duration-100 ${
            isDragging ? 'scale-110' : 'scale-100 animate-pulse'
          } ${
            exceedsLimit
              ? 'border-[#dc2626] shadow-[0_0_15px_rgba(220,38,38,0.6)]'
              : 'border-[#d4af3a] shadow-[0_0_15px_rgba(212,175,58,0.4)]'
          }`}
          style={{
            left: '50%',
            top: '50%',
            transform: `translate(${position.x}px, ${position.y}px) translate(-50%, -50%)`,
          }}
        >
          <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-[#f5f5dc]">
            @
          </div>
        </div>

        {/* Linha de preview de distância (vermelha se exceder) */}
        {isDragging && previewDistance > 0 && (
          <div
            className="absolute -top-4 left-1/2 h-1 w-64 -translate-x-1/2 bg-gradient-to-r from-transparent to-[#dc2626]/60"
            style={{
              transform: `scaleX(${Math.min(previewDistance / remaining, 1)})`,
            }}
          />
        )}

        <button
          onClick={onRemove}
          className="absolute right-2 top-2 rounded border border-[#33415a] px-2 py-1 text-[10px] text-dm-accent-crimson transition-colors hover:bg-[#33415a]/50"
        >
          ✕
        </button>
      </div>

      <div className="flex items-center gap-2 px-2">
        <span
          className={`font-mono text-[10px] ${exceedsLimit ? 'text-dm-accent-crimson' : 'text-dm-accent-emerald'}`}
        >
          {exceedsLimit
            ? 'Limite excedido!'
            : `Distância: ${previewDistance.toFixed(1)} / ${remaining.toFixed(1)}`}
        </span>
      </div>
    </div>
  );
}

export default TokenMovementController;

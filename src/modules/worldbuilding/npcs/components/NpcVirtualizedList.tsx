/* ============================================================================
   DungeonMaster — Lista Virtualizada de NPCs (Passo 44/50)
   Usa @tanstack/react-virtual para renderizar apenas os itens visíveis,
   permitindo campanhas com centenas de NPCs sem queda de FPS.
   ============================================================================ */

import { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { NpcSummary } from '../types';

interface NpcVirtualizedListProps {
  npcs: NpcSummary[];
  itemHeight: number;
  onSelect: (npc: NpcSummary) => void;
  selectedId: string | null;
  className?: string;
}

export function NpcVirtualizedList({
  npcs,
  itemHeight = 64,
  onSelect,
  selectedId,
  className,
}: NpcVirtualizedListProps) {
  const parentRef = useRef<HTMLDivElement | null>(null);

  const virtualizer = useVirtualizer({
    count: npcs.length,
    getScrollElement: () => parentRef.current ?? null,
    estimateSize: () => itemHeight,
    overscan: 10,
  });

  return (
    <div
      ref={parentRef}
      className={[
        'dm-bg-obsidian dm-border-subtle max-h-[600px] overflow-auto rounded-lg border p-2',
        className,
      ]
        .filter(Boolean)
        .join('')}
      style={{ height: virtualizer.getTotalSize() }}
    >
      {virtualizer.getVirtualItems().map((virtualItem) => {
        const npc = npcs[virtualItem.index];
        if (!npc) return null;

        return (
          <div
            key={npc.id}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              transform: `translateY(${virtualItem.start}px)`,
            }}
            className={`dm-flex dm-items-center dm-justify-between dm-bg-interactive dm-border-subtle mb-1 cursor-pointer rounded-md border p-2 transition-colors ${selectedId === npc.id ? 'dm-border-gold dm-bg-accent-gold/10' : 'hover:dm-bg-elevated hover:dm-border-accent-gold'}`}
            onClick={() => onSelect(npc)}
          >
            <div className="dm-flex dm-items-center min-w-0 flex-1 gap-3">
              {npc.portrait_path ? (
                <img
                  src={npc.portrait_path}
                  alt="Retrato"
                  className="dm-h-12 dm-w-12 dm-rounded-full dm-border-subtle dm-border object-cover"
                />
              ) : (
                <div className="dm-h-12 dm-w-12 dm-rounded-full dm-bg-accent-gold/20 dm-border dm-border-dm-gold/50 dm-flex dm-items-center dm-justify-center">
                  <span className="dm-text-lg dm-text-dm-gold">👤</span>
                </div>
              )}
              <div className="dm-flex dm-flex-col min-w-0">
                <div className="dm-text-sm dm-text-primary truncate font-medium">{npc.name}</div>
                <div className="dm-flex dm-items-center dm-text-xs dm-text-muted gap-2">
                  <span>{npc.role_or_title ?? 'Sem título'}</span>
                  <span>•</span>
                  <span>{npc.faction ?? 'Sem facção'}</span>
                </div>
              </div>
            </div>
            <span className="dm-text-xs dm-text-muted">
              {npc.disposition === 'HOSTIL'
                ? 'Hostil'
                : npc.disposition === 'ALLY'
                  ? 'Aliado'
                  : 'Neutro'}
            </span>
          </div>
        );
      })}
    </div>
  );
}

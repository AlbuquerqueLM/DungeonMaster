/* ============================================================================
   DungeonMaster — GridCatalog (Passo 22/50)
   Catálogo virtualizado de grids táticos com cards compactos, badge de tipo
   de malha, modo de exploração e botão rápido para criar batalha.
   ============================================================================ */

import React, { useState } from 'react';
import { useGridStore } from '../store';
import { Button, Input } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import { useVirtualizer } from '@tanstack/react-virtual';
const GRID_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  SQUARE: { label: 'Quadrada', color: '#10B981' },
  HEX_POINTY: { label: 'Hex Pointy', color: '#6366F1' },
  HEX_FLAT: { label: 'Hex Flat', color: '#8B5CF6' },
  NONE: { label: 'Sem Malha', color: '#9CA3AF' },
};

interface GridCatalogProps {
  className?: string;
  onSelect: (id: string) => void;
  onCreateBattle?: (gridId: string) => void;
}

export function GridCatalog({ className, onSelect, onCreateBattle }: GridCatalogProps) {
  const { grids, isLoading, error, clearError } = useGridStore((s) => ({
    grids: s.grids,
    isLoading: s.isLoading,
    error: s.error,
    clearError: s.clearError,
  }));

  const [query, setQuery] = useState('');

  const filtered = grids.filter((grid) => {
    const q = query.toLowerCase();
    if (q && !grid.name.toLowerCase().includes(q)) return false;
    return true;
  });

  const parentRef = React.useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current!,
    estimateSize: () => 140,
  });

  if (isLoading) {
    return (
      <div
        className={[
          'dm-bg-obsidian dm-border-subtle flex h-full flex-col overflow-hidden p-4',
          className,
        ]
          .filter(Boolean)
          .join('')}
      >
        <div className="dm-text-muted dm-text-xs py-8 text-center">Carregando grids táticos...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={['dm-bg-obsidian dm-border-subtle rounded-md border p-4', className]
          .filter(Boolean)
          .join('')}
      >
        <div className="dm-bg-accent-crimson/10 dm-border-crimson/20 rounded-md border p-3">
          <div className="dm-text-xs dm-accent-crimson">{error}</div>
          <button
            onClick={clearError}
            className="dm-text-[10px] dm-text-primary mt-1 hover:underline"
          >
            Dispensar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={[
        'dm-bg-obsidian dm-border-subtle flex h-full flex-col overflow-hidden p-4',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      <div className="dm-border-subtle flex items-center gap-2 border-b px-4 py-3">
        <span className="dm-text-[10px] dm-text-muted uppercase">Acervo de Grids Táticos</span>
      </div>

      <div className="space-y-3 p-3">
        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Buscar</label>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar grid..."
          />
        </div>

        {filtered.length === 0 ? (
          <div className="dm-text-muted dm-text-[10px] py-4 text-center">
            Nenhum grid tático encontrado.
          </div>
        ) : (
          <div
            ref={parentRef}
            className="dm-relative h-full overflow-auto"
            style={{ height: rowVirtualizer.getTotalSize() }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const grid = filtered[virtualRow.index];
              if (!grid) return null;
              const typeCfg = GRID_TYPE_LABELS[grid.map_type as string] || GRID_TYPE_LABELS.NONE;
              return (
                <div
                  key={grid.id}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className="dm-flex dm-items-center dm-justify-between dm-rounded-md dm-border dm-px-3 dm-py-3 dm-text-xs dm-font-ui dm-bg-interactive dm-border-subtle dm-text-secondary hover:dm-bg-elevated hover:dm-border-gold hover:dm-text-primary cursor-pointer transition-colors"
                  onClick={() => onSelect(grid.id)}
                >
                  <div className="dm-flex dm-items-center gap-3">
                    <div className="dm-w-10 dm-h-10 dm-rounded dm-bg-interactive dm-border-subtle dm-border dm-flex dm-items-center dm-justify-center overflow-hidden">
                      <RpgIcon
                        name="game-icons:grid"
                        size="md"
                        variant="default"
                        className="dm-text-muted"
                      />
                    </div>
                    <div className="dm-flex dm-flex-col">
                      <span className="dm-font-mono dm-text-xs dm-text-primary truncate">
                        {grid.name}
                      </span>
                      <span className="dm-text-[10px] dm-text-muted truncate">
                        {grid.width_px}×{grid.height_px} px
                      </span>
                    </div>
                  </div>
                  <div className="dm-flex dm-items-center gap-2">
                    <span className="dm-text-[10px] dm-font-mono dm-border dm-border-subtle dm-text-secondary rounded-full px-2 py-0.5">
                      {typeCfg!.label}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCreateBattle?.(grid.id);
                      }}
                    >
                      Batalha
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

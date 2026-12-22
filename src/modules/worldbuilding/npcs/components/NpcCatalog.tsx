/* ============================================================================
   DungeonMaster — NpcCatalog (Passo 21/50)
   Catálogo virtualizado de NPCs com cards compactos, badge de disposição,
   status e local de residência. Usa @tanstack/react-virtual para listas grandes.
   ============================================================================ */

import { useRef, useState } from 'react';
import { useNpcStore } from '../store';
import { Input } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { NpcDisposition, NpcStatus, ListNpcsFilters } from '../types';

const NPC_DISPOSITIONS: Record<NpcDisposition, { label: string; color: string }> = {
  ALLY: { label: 'Aliado', color: '#10B981' },
  NEUTRAL: { label: 'Neutro', color: '#F59E0B' },
  HOSTIL: { label: 'Hostil', color: '#DC2626' },
  UNKNOWN: { label: 'Desconhecido', color: '#9CA3AF' },
};

const NPC_STATUSES: Record<NpcStatus, { label: string; color: string }> = {
  alive: { label: 'Vivo', color: '#10B981' },
  dead: { label: 'Morto', color: '#DC2626' },
  missing: { label: 'Desaparecido', color: '#F59E0B' },
  captured: { label: 'Preso', color: '#6366F1' },
};

interface NpcCatalogProps {
  className?: string;
  onSelect: (id: string) => void;
}

export function NpcCatalog({ className, onSelect }: NpcCatalogProps) {
  const { npcs, isLoading, error, clearError } = useNpcStore((s) => ({
    npcs: s.npcs,
    isLoading: s.isLoading,
    error: s.error,
    clearError: s.clearError,
  }));

  const [query, setQuery] = useState('');
  const [localFilters, setLocalFilters] = useState<ListNpcsFilters>({});

  const filtered = npcs.filter((npc) => {
    const q = query.toLowerCase();
    if (q && !npc.name.toLowerCase().includes(q)) return false;
    if (localFilters.disposition && npc.disposition !== localFilters.disposition) return false;
    if (localFilters.status && npc.status !== localFilters.status) return false;
    if (localFilters.home_location_id && npc.home_location_id !== localFilters.home_location_id)
      return false;
    return true;
  });

  const parentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current!,
    estimateSize: () => 72,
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
        <div className="dm-text-muted dm-text-xs py-8 text-center">Carregando NPCs...</div>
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
        <span className="dm-text-[10px] dm-text-muted uppercase">Diretório de NPCs</span>
      </div>

      <div className="space-y-3 p-3">
        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Buscar</label>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar NPC..."
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Disposição</label>
          <select
            value={localFilters.disposition ?? ''}
            onChange={(e) => {
              const v = e.target.value as string;
              setLocalFilters((prev: ListNpcsFilters) => {
                if (v) {
                  return { ...prev, disposition: v as NpcDisposition };
                }
                const rest = { ...prev };
                delete rest.disposition;
                return rest;
              });
            }}
            className="dm-bg-interactive dm-text-primary dm-font-ui dm-border focus:dm-border-gold focus:ring-gold/20 dm-border-subtle w-full rounded-md px-4 py-2.5 transition-colors focus:outline-none focus:ring-1"
          >
            <option value="">Todos</option>
            {Object.entries(NPC_DISPOSITIONS).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Status</label>
          <select
            value={localFilters.status ?? ''}
            onChange={(e) => {
              const v = e.target.value as string;
              setLocalFilters((prev: ListNpcsFilters) => {
                if (v) {
                  return { ...prev, status: v as NpcStatus };
                }
                const rest = { ...prev };
                delete rest.status;
                return rest;
              });
            }}
            className="dm-bg-interactive dm-text-primary dm-font-ui dm-border focus:dm-border-gold focus:ring-gold/20 dm-border-subtle w-full rounded-md px-4 py-2.5 transition-colors focus:outline-none focus:ring-1"
          >
            <option value="">Todos</option>
            {Object.entries(NPC_STATUSES).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.label}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="dm-text-muted dm-text-[10px] py-4 text-center">
            Nenhum NPC encontrado.
          </div>
        ) : (
          <div
            ref={parentRef}
            className="dm-relative h-full overflow-auto"
            style={{ height: rowVirtualizer.getTotalSize() }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const npc = filtered[virtualRow.index];
              if (!npc) return null;
              const dispositionCfg = NPC_DISPOSITIONS[npc.disposition];
              const statusCfg = NPC_STATUSES[npc.status];
              return (
                <div
                  key={npc.id}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className="dm-flex dm-items-center dm-justify-between dm-rounded-md dm-border dm-px-3 dm-py-2 dm-text-xs dm-font-ui dm-bg-interactive dm-border-subtle dm-text-secondary hover:dm-bg-elevated hover:dm-border-gold hover:dm-text-primary cursor-pointer transition-colors"
                  onClick={() => onSelect(npc.id)}
                >
                  <div className="dm-flex dm-items-center gap-3">
                    <div className="dm-w-8 dm-h-8 dm-rounded-full dm-bg-interactive dm-border-subtle dm-border dm-flex dm-items-center dm-justify-center overflow-hidden">
                      <RpgIcon
                        name="game-icons:hooded-figure"
                        size="md"
                        variant="default"
                        className="dm-text-muted"
                      />
                    </div>
                    <div className="dm-flex dm-flex-col">
                      <span className="dm-font-mono dm-text-xs dm-text-primary truncate">
                        {npc.name}
                      </span>
                      {npc.role_or_title && (
                        <span className="dm-text-[10px] dm-text-muted truncate">
                          {npc.role_or_title}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="dm-flex dm-items-center gap-2">
                    <span className="dm-text-[10px] dm-font-mono dm-border dm-border-subtle dm-text-secondary rounded-full px-2 py-0.5">
                      {dispositionCfg!.label}
                    </span>
                    <span className="dm-text-[10px] dm-font-mono dm-border dm-border-subtle dm-text-secondary rounded-full px-2 py-0.5">
                      {statusCfg!.label}
                    </span>
                    {npc.home_location_name && (
                      <span className="dm-text-[10px] dm-text-muted truncate">
                        {npc.home_location_name}
                      </span>
                    )}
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

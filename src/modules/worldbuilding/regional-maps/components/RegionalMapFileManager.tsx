/* ============================================================================
   DungeonMaster — RegionalMapFileManager (Passo 19/50)
   File manager lateral da aba "Mapas Regionais": lista os mapas regionais
   da campanha ativa, permite criar novos mapas, selecionar um mapa para
   edição e excluir mapas existentes.
   ============================================================================ */

import { useCallback } from 'react';
import { useRegionalMapStore } from '../store';
import { Button } from '@shared/components/ui';
import { useCampaignStore } from '@core/campaigns';
import { Trash2, MapPin, Image, Map as MapIcon } from 'lucide-react';
import type { RegionalMapSummary, LocationSummary } from '../types';

interface RegionalMapFileManagerProps {
  className?: string;
}

export function RegionalMapFileManager({ className }: RegionalMapFileManagerProps) {
  const {
    maps,
    activeMap,
    isLoading,
    error,
    clearError,
    createRegionalMap,
    deleteMap,
    selectMap,
    locations,
  } = useRegionalMapStore();

  const { activeCampaignId } = useCampaignStore();

  const handleCreate = useCallback(async () => {
    const name = window.prompt('Nome do mapa regional:');
    if (!name || !name.trim()) return;
    try {
      await createRegionalMap({
        campaign_id: activeCampaignId!,
        name: name.trim(),
        image_bytes: [],
      });
    } catch {
      // erro já é tratado pelo store
    }
  }, [activeCampaignId, createRegionalMap]);

  const handleDelete = useCallback(
    async (id: string) => {
      if (!window.confirm('Tem certeza que deseja excluir este mapa regional?')) return;
      try {
        await deleteMap(id);
      } catch {
        // erro já é tratado pelo store
      }
    },
    [deleteMap]
  );

  return (
    <div
      className={['dm-bg-obsidian dm-border-subtle flex h-full flex-col overflow-hidden', className]
        .filter(Boolean)
        .join('')}
    >
      <div className="dm-border-subtle flex items-center justify-between border-b px-4 py-3">
        <h3 className="dm-font-display dm-text-sm dm-text-primary">Mapas Regionais</h3>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleCreate} leftIcon="+">
            Novo
          </Button>
        </div>
      </div>

      <div className="flex-1 space-y-2 overflow-auto p-3">
        {isLoading ? (
          <div className="dm-text-muted dm-text-xs py-8 text-center">Carregando mapas...</div>
        ) : error ? (
          <div className="dm-bg-accent-crimson/10 dm-border-crimson/20 rounded-md border p-3">
            <div className="dm-text-xs dm-accent-crimson">{error}</div>
            <button
              onClick={clearError}
              className="dm-text-[10px] dm-text-primary mt-1 hover:underline"
            >
              Dispensar
            </button>
          </div>
        ) : maps.length === 0 ? (
          <div className="dm-text-muted dm-text-xs py-8 text-center">
            Nenhum mapa regional nesta campanha.
          </div>
        ) : (
          <div className="space-y-1.5">
            {maps.map((m: RegionalMapSummary) => {
              const isActive = activeMap?.id === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    selectMap(m.id);
                  }}
                  className={[
                    'dm-flex dm-items-center dm-justify-between dm-rounded-md dm-border px-3 py-2',
                    'dm-text-xs dm-font-ui transition-all duration-150',
                    isActive
                      ? 'dm-bg-accent-gold/10 dm-border-gold dm-text-primary'
                      : 'dm-bg-interactive dm-border-subtle dm-text-secondary hover:dm-bg-elevated hover:dm-border-gold hover:dm-text-primary',
                  ].join('')}
                >
                  <div className="dm-flex dm-items-center gap-3">
                    <MapPin className="dm-text-muted h-4 w-4" />
                    <div className="dm-truncate w-full">{m.name}</div>
                    {m.linked_location_id && (
                      <span className="dm-flex dm-items-center dm-text-[10px] dm-accent-emerald gap-1">
                        <Image className="h-3 w-3" />
                        <span>Vinculado</span>
                      </span>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(m.id);
                    }}
                    className="dm-text-crimson hover:dm-text-accent-crimson dm-text-xs"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {locations.length > 0 && (
        <div className="dm-border-subtle border-t p-3">
          <div className="dm-flex dm-items-center mb-2 gap-2">
            <MapIcon className="dm-text-muted h-4 w-4" />
            <span className="dm-text-[10px] dm-text-muted uppercase">Vínculo com Lugares</span>
          </div>
          <div className="space-y-1">
            {locations.map((loc: LocationSummary) => (
              <div
                key={loc.id}
                className="dm-flex dm-items-center dm-justify-between dm-rounded-md dm-border dm-bg-interactive dm-border-subtle dm-text-xs px-3 py-2"
              >
                <span className="dm-text-secondary w-full truncate">{loc.name}</span>
                {loc.linked_regional_map_id ? (
                  <span className="dm-text-[10px] dm-accent-gold">Mapeado</span>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

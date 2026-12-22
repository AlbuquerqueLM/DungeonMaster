/* ============================================================================
   DungeonMaster — Bridge: Pagina do Mapa Mundi (Passo 17/50)
   Re-exporta o CartographyCanvas para o caminho esperado pelo Navigation Registry.
   ============================================================================ */

import { useEffect } from 'react';
import { useCampaignStore } from '@core/campaigns';
import { useWorldMapStore } from '@modules/worldbuilding/world-map';
import { listMaps } from '@modules/worldbuilding/world-map/ipc';
import { CartographyCanvas } from '@modules/worldbuilding/world-map/components';

export function WorldMapPage() {
  const { activeCampaignId } = useCampaignStore();
  const { maps, activeMap, fetchMaps, selectMap } =
    useWorldMapStore();

  useEffect(() => {
    if (activeCampaignId) {
      fetchMaps(activeCampaignId, 'WORLD');
    }
  }, [activeCampaignId, fetchMaps]);

  useEffect(() => {
    if (!activeMap && maps.length > 0) {
      selectMap(maps[0].id);
    }
  }, [maps, activeMap, selectMap]);

  if (!activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col items-center justify-center p-6">
        <div className="dm-bg-elevated dm-border-subtle border rounded-lg p-8 text-center">
          <div className="dm-text-muted dm-text-sm">Selecione uma Campanha</div>
          <div className="dm-text-xs dm-text-muted mt-1">
            Escolha uma campanha para abrir o Mapa Mundi.
          </div>
        </div>
      </div>
    );
  }

  if (maps.length === 0) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col items-center justify-center p-6">
        <div className="dm-bg-elevated dm-border-subtle border rounded-lg p-8 text-center">
          <div className="dm-text-muted dm-text-sm">Nenhum Mapa Mundi</div>
          <div className="dm-text-xs dm-text-muted mt-1">
            Nao ha mapas mundi nesta campanha. Use o modulo de cartografia para
            enviar um mapa.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
      <CartographyCanvas map={activeMap!} className="flex-1" />
    </div>
  );
}

/* ============================================================================
   DungeonMaster — Bridge: Página de Mapas Regionais (Passo 19/50)
   Tela completa da aba "Mapas Regionais": gerenciador de arquivos lateral,
   engine cartográfica reutilizada (CartographyCanvas), vínculo bidirecional
   com locations, estúdio de retrato/token e anotações secretas do GM.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import { useActiveRuleSystem } from '@core/ruleSystems';
import { useRegionalMapStore, type RegionalMapTab } from '@modules/worldbuilding/regional-maps';
import {
  RegionalMapFileManager,
  RegionalMapCanvas,
  LocationLinkPanel,
  MapAnnotationsPanel,
  CreateRegionalMapModal,
} from '@modules/worldbuilding/regional-maps/components';
import { Button, Drawer, Panel } from '@shared/components/ui';
import { Map as MapIcon, Pin, FileText, ShieldAlert } from 'lucide-react';

export function RegionalMapsPage() {
  const { activeCampaignId } = useCampaignStore();
  const { isLoading, error, clearError, fetchMaps, fetchLocations, activeTab, setActiveTab } =
    useRegionalMapStore();
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const { adapter, isLoaded, label } = useActiveRuleSystem();

  useEffect(() => {
    if (activeCampaignId) {
      fetchMaps(activeCampaignId);
      fetchLocations(activeCampaignId);
    }
  }, [activeCampaignId, fetchMaps, fetchLocations]);

  const handleCreateMap = () => setCreateModalOpen(true);

  const tabLabel: Record<RegionalMapTab, string> = {
    mapa: 'Mapa',
    vinculos: 'Vínculos',
    notas: 'Anotações GM',
  };

  const tabIcon: Record<RegionalMapTab, React.ElementType> = {
    mapa: MapIcon,
    vinculos: Pin,
    notas: FileText,
  };

  if (!activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col items-center justify-center p-6">
        <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-8 text-center">
          <div className="dm-text-muted dm-text-sm">Selecione uma Campanha</div>
          <div className="dm-text-xs dm-text-muted mt-1">
            Escolha uma campanha para gerenciar mapas regionais.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
      {/* Cabeçalho */}
      <div className="dm-border-subtle flex items-center justify-between border-b px-4 py-3">
        <div className="dm-flex dm-items-center gap-3">
          <h2 className="dm-font-display dm-text-base dm-text-primary">Mapas Regionais</h2>
          {isLoaded && adapter && (
            <span className="dm-flex dm-items-center dm-bg-accent-gold/10 dm-border-gold/20 gap-1 rounded-md border px-2 py-0.5">
              <span className="dm-text-[10px] dm-accent-gold">Sistema:</span>
              <span className="dm-text-[10px] dm-text-primary">{label}</span>
            </span>
          )}
        </div>
        <div className="dm-flex dm-items-center gap-2">
          <Button variant="primary-gold" size="sm" onClick={handleCreateMap} disabled={isLoading}>
            Novo Mapa Regional
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar: Gerenciador de Arquivos */}
        <div className="dm-border-subtle w-80 shrink-0 border-r">
          <RegionalMapFileManager />
        </div>

        {/* Área principal */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Sub-tabs */}
          <div className="dm-border-subtle flex gap-4 overflow-x-auto border-b px-4 py-2">
            {(['mapa', 'vinculos', 'notas'] as RegionalMapTab[]).map((tab) => {
              const TabIcon = tabIcon[tab];
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={[
                    'dm-flex dm-items-center dm-px-3 dm-py-2 dm-rounded-md dm-text-xs dm-font-ui gap-2 transition-colors',
                    activeTab === tab
                      ? 'dm-bg-accent-gold/10 dm-border-gold dm-text-primary'
                      : 'dm-text-secondary hover:dm-text-primary hover:dm-bg-elevated',
                  ].join('')}
                >
                  <TabIcon className="h-4 w-4" />
                  {tabLabel[tab]}
                </button>
              );
            })}
          </div>

          {/* Conteúdo da sub-aba */}
          <div className="flex-1 overflow-auto p-4">
            {activeTab === 'mapa' && (
              <Panel header="Engine Cartográfica — Mapa Regional">
                <RegionalMapCanvas className="h-full flex-1" />
              </Panel>
            )}
            {activeTab === 'vinculos' && (
              <Panel header="Vínculo Bidirecional — Mapa ↔ Lugar">
                <LocationLinkPanel className="flex-1" />
              </Panel>
            )}
            {activeTab === 'notas' && (
              <Panel header="Anotações Secretas do Mestre">
                <MapAnnotationsPanel className="flex-1" />
              </Panel>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="dm-bg-accent-crimson/10 dm-border-crimson/20 fixed right-4 top-4 z-50 rounded-md border p-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="dm-accent-crimson h-4 w-4" />
            <span className="dm-text-xs dm-accent-crimson">{error}</span>
            <button
              onClick={clearError}
              className="dm-text-primary ml-2 mt-1 text-[10px] hover:underline"
            >
              Dispensar
            </button>
          </div>
        </div>
      )}

      <Drawer
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Criar Mapa Regional"
        width="w-80"
      >
        <CreateRegionalMapModal
          onClose={() => setCreateModalOpen(false)}
          onSuccess={() => {
            setCreateModalOpen(false);
            if (activeCampaignId) {
              fetchMaps(activeCampaignId);
            }
          }}
        />
      </Drawer>
    </div>
  );
}

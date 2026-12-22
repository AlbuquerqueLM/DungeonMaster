/* ============================================================================
   DungeonMaster — LocationsWikiPage (Passo 20/50)
   Página da Wiki de Worldbuilding em split-view: navegador hierárquico à
   esquerda, página da wiki do lugar no centro, painel de habitantes à direita.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import {
  useLocationStore,
  LocationTreeBrowser,
  ResidentNpcsPanel,
  ReadAloudBox,
  type LocationTab,
} from '../index';
import { Panel } from '@shared/components/ui';
import { Button, Input, Select, Textarea } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import { ShieldAlert } from 'lucide-react';

const TAB_LABELS: Record<LocationTab, string> = {
  descricao: 'Descrição',
  habitantes: 'Habitantes',
  missoes: 'Missões',
  segredos: 'Segredos do Mestre',
};

const LOCATION_TYPE_LABELS: Record<string, string> = {
  CONTINENTE: 'Continente',
  REINO_NACAO: 'Reino / Nação',
  CIDADE: 'Cidade',
  VILA: 'Vila',
  MASMORRA_RUINA: 'Masmorra / Ruína',
  ESTABELECIMENTO_TAVERNA: 'Estabelecimento / Taverna',
  PONTO_INTERESSE: 'Ponto de Interesse',
};

export function LocationsWikiPage() {
  const { activeCampaignId } = useCampaignStore();
  const {
    tree,
    isLoading,
    error,
    clearError,
    activeLocation,
    details,
    activeTab,
    setActiveTab,
    fetchTree,
    fetchFlat,
    createLocation,
    updateLocation,
    deleteLocation,
  } = useLocationStore((s) => ({
    tree: s.tree,
    isLoading: s.isLoading,
    error: s.error,
    clearError: s.clearError,
    activeLocation: s.activeLocation,
    details: s.details,
    activeTab: s.activeTab,
    setActiveTab: s.setActiveTab,
    fetchTree: s.fetchTree,
    fetchFlat: s.fetchFlat,
    createLocation: s.createLocation,
    updateLocation: s.updateLocation,
    deleteLocation: s.deleteLocation,
  }));

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [localName, setLocalName] = useState('');
  const [localDescription, setLocalDescription] = useState('');
  const [localArrivalNarration, setLocalArrivalNarration] = useState('');
  const [localGmSecrets, setLocalGmSecrets] = useState('');

  useEffect(() => {
    if (activeCampaignId) {
      fetchTree(activeCampaignId);
      fetchFlat(activeCampaignId);
    }
  }, [activeCampaignId, fetchTree, fetchFlat]);

  useEffect(() => {
    const loc = activeLocation;
    if (loc) {
      setLocalName(loc.name);
      setLocalDescription(loc.description ?? '');
      setLocalArrivalNarration(loc.arrival_narration ?? '');
      setLocalGmSecrets(loc.gm_secrets ?? '');
    }
  }, [activeLocation]);

  const handleCreateLocation = useCallback(async () => {
    if (!localName.trim() || !activeCampaignId) return;
    try {
      await createLocation({
        campaign_id: activeCampaignId,
        parent_location_id: activeLocation?.id ?? null,
        name: localName.trim(),
        location_type: 'PONTO_INTERESSE',
        ...(localDescription ? { description: localDescription } : {}),
        ...(localArrivalNarration ? { arrival_narration: localArrivalNarration } : {}),
        ...(localGmSecrets ? { gm_secrets: localGmSecrets } : {}),
      });
      setCreateModalOpen(false);
      setEditMode(false);
      fetchTree(activeCampaignId);
      fetchFlat(activeCampaignId);
    } catch {
      // erro já é tratado pelo store
    }
  }, [
    createLocation,
    activeCampaignId,
    activeLocation,
    localName,
    localDescription,
    localArrivalNarration,
    localGmSecrets,
    fetchTree,
    fetchFlat,
  ]);

  const handleUpdateLocation = useCallback(async () => {
    if (!activeLocation) return;
    try {
      await updateLocation({
        id: activeLocation.id,
        name: localName.trim(),
        ...(localDescription ? { description: localDescription } : {}),
        ...(localArrivalNarration ? { arrival_narration: localArrivalNarration } : {}),
        ...(localGmSecrets ? { gm_secrets: localGmSecrets } : {}),
      });
      setEditMode(false);
      if (activeCampaignId) {
        fetchTree(activeCampaignId);
        fetchFlat(activeCampaignId);
      }
    } catch {
      // erro já é tratado pelo store
    }
  }, [
    updateLocation,
    activeLocation,
    activeCampaignId,
    localName,
    localDescription,
    localArrivalNarration,
    localGmSecrets,
    fetchTree,
    fetchFlat,
  ]);

  const handleDeleteLocation = useCallback(async () => {
    if (!activeLocation) return;
    if (!window.confirm(`Excluir o lugar "${activeLocation.name}"?`)) return;
    try {
      await deleteLocation(activeLocation.id);
      if (activeCampaignId) {
        fetchTree(activeCampaignId);
        fetchFlat(activeCampaignId);
      }
    } catch {
      // erro já é tratado pelo store
    }
  }, [deleteLocation, activeLocation, activeCampaignId, fetchTree, fetchFlat]);

  const handleProjectReadAloud = useCallback(() => {
    window.dispatchEvent(
      new CustomEvent('dm:live-project-text', {
        detail: {
          text: activeLocation?.arrival_narration ?? '',
          title: activeLocation?.name ?? '',
        },
      })
    );
  }, [activeLocation]);

  if (!activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col items-center justify-center p-6">
        <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-8 text-center">
          <div className="dm-text-muted dm-text-sm">Selecione uma Campanha</div>
          <div className="dm-text-xs dm-text-muted mt-1">
            Escolha uma campanha para gerenciar lugares.
          </div>
        </div>
      </div>
    );
  }

  const loc = details?.location ?? activeLocation;

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
      {/* Cabeçalho */}
      <div className="dm-border-subtle flex items-center justify-between border-b px-4 py-3">
        <div className="dm-flex dm-items-center gap-3">
          <h2 className="dm-font-display dm-text-base dm-text-primary">Wiki de Lugares</h2>
          {tree.length === 0 && (
            <span className="dm-text-[10px] dm-text-muted">
              Nenhum lugar ainda. Crie o primeiro!
            </span>
          )}
        </div>
        <div className="dm-flex dm-items-center gap-2">
          <Button
            variant="primary-gold"
            size="sm"
            onClick={() => setCreateModalOpen(true)}
            disabled={isLoading}
          >
            Novo Lugar
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Esquerda: Navegador Hierárquico */}
        <div className="dm-border-subtle w-80 shrink-0 border-r">
          <LocationTreeBrowser />
        </div>

        {/* Centro + Direita: Página da Wiki */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {isLoading ? (
            <div className="dm-text-muted dm-text-xs py-20 text-center">Carregando lugares...</div>
          ) : !loc ? (
            <div className="dm-flex dm-flex-col dm-items-center dm-justify-center dm-text-center py-20">
              <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-8 text-center">
                <div className="dm-text-muted dm-text-sm">Selecione um lugar</div>
                <div className="dm-text-xs dm-text-muted mt-1">
                  Clique em um lugar no navegador à esquerda para ver seus detalhes.
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4">
                <Panel header={`Lugar: ${loc.name}`}>
                  {/* Cabeçalho imersivo do lugar */}
                  <div className="dm-bg-elevated dm-border-subtle mb-6 rounded-lg border p-4">
                    <div className="dm-flex dm-items-center mb-3 gap-3">
                      <RpgIcon
                        name={loc.icon_name || 'game-icons:map-marker'}
                        size="lg"
                        variant="glow-gold"
                      />
                      <div className="flex-1">
                        {editMode ? (
                          <Input
                            value={localName}
                            onChange={(e) => setLocalName(e.target.value)}
                            className="dm-font-display dm-text-lg dm-text-primary border-none bg-transparent focus:ring-0"
                            autoFocus
                          />
                        ) : (
                          <h3 className="dm-font-display dm-text-lg dm-text-primary">{loc.name}</h3>
                        )}
                        <span className="dm-flex dm-items-center dm-text-[10px] dm-text-muted gap-1">
                          {LOCATION_TYPE_LABELS[loc.location_type] || loc.location_type}
                        </span>
                      </div>
                      <div className="dm-flex dm-items-center gap-2">
                        <button
                          onClick={() => setEditMode(!editMode)}
                          className="dm-text-xs dm-text-muted hover:dm-text-primary"
                        >
                          {editMode ? 'Concluir' : 'Editar'}
                        </button>
                        <button
                          onClick={handleDeleteLocation}
                          className="dm-text-xs dm-accent-crimson hover:dm-text-accent-crimson"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>

                    {editMode && (
                      <div className="mt-4 space-y-3">
                        <div className="flex flex-col gap-1">
                          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
                            Tipo de lugar
                          </label>
                          <Select value={loc.location_type} onChange={() => {}}>
                            {Object.entries({
                              CONTINENTE: 'Continente',
                              REINO_NACAO: 'Reino / Nação',
                              CIDADE: 'Cidade',
                              VILA: 'Vila',
                              MASMORRA_RUINA: 'Masmorra / Ruína',
                              ESTABELECIMENTO_TAVERNA: 'Estabelecimento / Taverna',
                              PONTO_INTERESSE: 'Ponto de Interesse',
                            }).map(([key, label]) => (
                              <option key={key} value={key}>
                                {label}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div className="dm-flex dm-justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => setEditMode(false)}>
                            Cancelar
                          </Button>
                          <Button
                            variant="primary-gold"
                            size="sm"
                            onClick={handleUpdateLocation}
                            disabled={!localName.trim()}
                          >
                            Salvar
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Read-Aloud Box */}
                  <ReadAloudBox
                    text={loc.arrival_narration ?? ''}
                    onCopy={() => {
                      navigator.clipboard.writeText(loc.arrival_narration ?? '');
                    }}
                    onProject={handleProjectReadAloud}
                  />

                  {/* Abas de conteúdo */}
                  <div className="dm-border-subtle mb-4 flex gap-4 overflow-x-auto border-b px-4 py-2">
                    {(['descricao', 'habitantes', 'missoes', 'segredos'] as LocationTab[]).map(
                      (tab) => (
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
                          {TAB_LABELS[tab]}
                        </button>
                      )
                    )}
                  </div>

                  {/* Conteúdo da aba */}
                  <div className="space-y-4">
                    {activeTab === 'descricao' && (
                      <div className="flex flex-col gap-3">
                        <div className="dm-flex dm-items-center dm-text-xs dm-text-muted gap-2 uppercase">
                          <span>Descrição Geral & Arquitetura</span>
                        </div>
                        <Textarea
                          value={localDescription}
                          onChange={(e) => setLocalDescription(e.target.value)}
                          rows={6}
                          className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary focus:dm-outline-none rounded border"
                        />
                        <div className="dm-flex dm-justify-end">
                          <Button
                            variant="primary-gold"
                            size="sm"
                            onClick={handleUpdateLocation}
                            disabled={!localName.trim()}
                          >
                            Salvar Alterações
                          </Button>
                        </div>
                      </div>
                    )}
                    {activeTab === 'habitantes' && <ResidentNpcsPanel />}
                    {activeTab === 'missoes' && (
                      <div className="dm-bg-obsidian dm-border-subtle rounded-md border p-4">
                        <div className="dm-text-muted dm-text-xs py-8 text-center">
                          Missões vinculadas aparecerão aqui.
                        </div>
                      </div>
                    )}
                    {activeTab === 'segredos' && (
                      <div className="dm-bg-accent-crimson/5 dm-border-crimson/20 rounded-md border p-4">
                        <div className="dm-flex dm-items-center mb-3 gap-2">
                          <ShieldAlert className="dm-accent-crimson h-4 w-4" />
                          <span className="dm-text-xs dm-accent-crimson font-medium">
                            Segredos & Ganchos do Mestre
                          </span>
                        </div>
                        <Textarea
                          value={localGmSecrets}
                          onChange={(e) => setLocalGmSecrets(e.target.value)}
                          rows={6}
                          placeholder="Notas privadas, segredos e ganchos de aventura..."
                          className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary focus:dm-outline-none rounded border"
                        />
                        <div className="dm-flex dm-justify-end mt-2">
                          <Button
                            variant="danger-crimson"
                            size="sm"
                            onClick={handleUpdateLocation}
                            disabled={!localName.trim()}
                          >
                            Salvar Segredos
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </Panel>
              </div>

              <div className="dm-border-subtle w-80 shrink-0 border-l">
                <ResidentNpcsPanel />
              </div>
            </div>
          )}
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

      <div
        className="bg-dm-bg-void/60 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm"
        aria-hidden={!createModalOpen ? 'true' : 'false'}
      >
        {createModalOpen && (
          <div className="dm-bg-elevated dm-border-strong w-full max-w-md rounded-lg border p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="dm-font-display dm-text-base dm-text-primary">Novo Lugar</h3>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="dm-text-muted hover:dm-text-primary rounded-sm p-1"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreateLocation();
              }}
              className="space-y-4"
            >
              <div className="flex flex-col gap-1">
                <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
                  Nome do lugar
                </label>
                <Input
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                  placeholder="Ex: Vila de Arraial do Cabo"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Descrição</label>
                <Input
                  value={localDescription}
                  onChange={(e) => setLocalDescription(e.target.value)}
                  placeholder="Descrição breve..."
                />
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setCreateModalOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="primary-gold"
                  size="sm"
                  onClick={handleCreateLocation}
                  disabled={!localName.trim()}
                >
                  Criar Lugar
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

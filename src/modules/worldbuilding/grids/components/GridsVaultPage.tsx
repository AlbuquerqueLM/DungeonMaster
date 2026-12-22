/* ============================================================================
   DungeonMaster — GridsVaultPage (Passo 22/50)
   Página principal da aba "Grids Táticos": acervo virtualizado à esquerda,
   editor de grid PixiJS no centro e painel de configuração à direita.
   ============================================================================ */

import React, { useCallback, useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import { useGridStore, GridCatalog, GridEditorCanvas, GridConfigPanel } from '../index';
import { Button, Input } from '@shared/components/ui';
import { ShieldAlert } from 'lucide-react';

export function GridsVaultPage() {
  const { activeCampaignId } = useCampaignStore();
  const {
    grids,
    isLoading,
    error,
    clearError,
    activeGrid,
    gridConfig,
    fetchGrids,
    selectGrid,
    uploadTacticalGrid,
    createTacticalGrid,
    walls,
    lights,
    fogConfig,
    playerVision,
  } = useGridStore((s) => ({
    grids: s.grids,
    isLoading: s.isLoading,
    error: s.error,
    clearError: s.clearError,
    activeGrid: s.activeGrid,
    gridConfig: s.gridConfig,
    fetchGrids: s.fetchGrids,
    selectGrid: s.selectGrid,
    uploadTacticalGrid: s.uploadTacticalGrid,
    createTacticalGrid: s.createTacticalGrid,
    walls: s.walls,
    lights: s.lights,
    fogConfig: s.fogConfig,
    playerVision: s.playerVision,
  }));

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [newGridName, setNewGridName] = useState('');
  const [gridImageBytes, setGridImageBytes] = useState<number[] | null>(null);

  useEffect(() => {
    if (activeCampaignId) {
      fetchGrids(activeCampaignId);
    }
  }, [activeCampaignId, fetchGrids]);

  const handleSelectGrid = useCallback(
    (id: string) => {
      selectGrid(id);
    },
    [selectGrid]
  );

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const arrayBuffer = reader.result as ArrayBuffer;
      const bytes = Array.from(new Uint8Array(arrayBuffer));
      setGridImageBytes(bytes);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleCreateGrid = useCallback(async () => {
    if (!activeCampaignId || !newGridName.trim()) return;
    try {
      await createTacticalGrid({ campaignId: activeCampaignId, name: newGridName.trim() });
      setUploadModalOpen(false);
      setNewGridName('');
    } catch {
      // erro já é tratado pelo store
    }
  }, [createTacticalGrid, activeCampaignId, newGridName]);

  const handleUploadGrid = useCallback(async () => {
    if (!activeCampaignId || !newGridName.trim() || !gridImageBytes) return;
    try {
      await uploadTacticalGrid({
        campaign_id: activeCampaignId,
        name: newGridName.trim(),
        image_bytes: gridImageBytes,
      });
      setUploadModalOpen(false);
      setNewGridName('');
      setGridImageBytes(null);
    } catch {
      // erro já é tratado pelo store
    }
  }, [uploadTacticalGrid, activeCampaignId, newGridName, gridImageBytes]);

  if (!activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col items-center justify-center p-6">
        <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-8 text-center">
          <div className="dm-text-muted dm-text-sm">Selecione uma Campanha</div>
          <div className="dm-text-xs dm-text-muted mt-1">
            Escolha uma campanha para gerenciar grids táticos.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
      <div className="dm-border-subtle flex items-center justify-between border-b px-4 py-3">
        <div className="dm-flex dm-items-center gap-3">
          <h2 className="dm-font-display dm-text-base dm-text-primary">Grids Táticos</h2>
          {grids.length === 0 && (
            <span className="dm-text-[10px] dm-text-muted">
              Nenhum grid ainda. Crie o primeiro!
            </span>
          )}
        </div>
        <div className="dm-flex dm-items-center gap-2">
          <Button
            variant="primary-gold"
            size="sm"
            onClick={() => setUploadModalOpen(true)}
            disabled={isLoading}
          >
            Novo Grid
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="dm-border-subtle w-96 shrink-0 border-r">
          <GridCatalog onSelect={handleSelectGrid} />
        </div>

        <div className="flex flex-1 flex-col overflow-hidden">
          {isLoading ? (
            <div className="dm-text-muted dm-text-xs py-20 text-center">Carregando grids...</div>
          ) : grids.length === 0 ? (
            <div className="dm-flex dm-flex-col dm-items-center dm-justify-center dm-text-center py-20">
              <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-8 text-center">
                <div className="dm-text-muted dm-text-sm">Nenhum grid tático nesta campanha</div>
                <div className="dm-text-xs dm-text-muted mt-1">
                  Crie ou faça upload de um grid tático para começar.
                </div>
              </div>
            </div>
          ) : (
            <GridEditorCanvas
              map={activeGrid!}
              gridConfig={gridConfig}
              walls={walls}
              lights={lights}
              fogConfig={fogConfig}
              playerVision={playerVision}
              partyPosition={null}
              mapId={activeGrid?.id ?? ''}
              className="h-full flex-1"
            />
          )}
        </div>

        <div className="dm-border-subtle w-96 shrink-0 border-l">
          <GridConfigPanel />
        </div>
      </div>

      {error && (
        <div className="dm-bg-accent-crimson/10 dm-border-crimson/20 fixed right-4 top-4 z-50 rounded-md border p-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="dm-accent-crimson h-4 w-4" />
            <span className="dm-text-xs dm-accent-crimson">{error}</span>
            <button
              onClick={clearError}
              className="dm-text-xs dm-accent-crimson ml-2 hover:underline"
            >
              Dispensar
            </button>
          </div>
        </div>
      )}

      <div
        className="bg-dm-bg-void/60 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm"
        aria-hidden={!uploadModalOpen ? 'true' : 'false'}
      >
        {uploadModalOpen && (
          <div className="dm-bg-elevated dm-border-strong w-full max-w-md rounded-lg border p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="dm-font-display dm-text-base dm-text-primary">Novo Grid Tático</h3>
              <button
                onClick={() => setUploadModalOpen(false)}
                className="dm-text-muted hover:dm-text-primary rounded-sm p-1"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreateGrid();
              }}
              className="space-y-4"
            >
              <div className="flex flex-col gap-1">
                <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
                  Nome do grid
                </label>
                <Input
                  value={newGridName}
                  onChange={(e) => setNewGridName(e.target.value)}
                  placeholder="Ex: Masmorra do Dragão"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
                  Imagem do grid (opcional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadImage}
                  className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary rounded border px-2 py-1"
                />
                {gridImageBytes && (
                  <span className="dm-text-[10px] dm-accent-emerald">
                    Imagem selecionada ({gridImageBytes.length} bytes)
                  </span>
                )}
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setUploadModalOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="primary-gold"
                  size="sm"
                  onClick={handleUploadGrid}
                  disabled={!newGridName.trim()}
                >
                  Criar Grid
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   DungeonMaster — NpcsWikiPage (Passo 21/50)
   Página da Wiki de NPCs em split-view: catálogo virtualizado à esquerda,
   dossiê de interpretação no centro e modal de criação.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import { useNpcStore, NpcCatalog, NpcDossier } from '../index';
import { Button, Input } from '@shared/components/ui';
import { ShieldAlert } from 'lucide-react';

export function NpcsWikiPage() {
  const { activeCampaignId } = useCampaignStore();
  const { npcs, isLoading, error, clearError, fetchNpcs, selectNpc, createNpc } = useNpcStore(
    (s) => ({
      npcs: s.npcs,
      isLoading: s.isLoading,
      error: s.error,
      clearError: s.clearError,
      fetchNpcs: s.fetchNpcs,
      selectNpc: s.selectNpc,
      createNpc: s.createNpc,
    })
  );

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newNpcName, setNewNpcName] = useState('');

  useEffect(() => {
    if (activeCampaignId) {
      fetchNpcs(activeCampaignId);
    }
  }, [activeCampaignId, fetchNpcs]);

  const handleSelectNpc = useCallback(
    (id: string) => {
      selectNpc(id);
    },
    [selectNpc]
  );

  const handleCreateNpc = useCallback(async () => {
    if (!activeCampaignId || !newNpcName.trim()) return;
    try {
      await createNpc({
        campaign_id: activeCampaignId,
        name: newNpcName.trim(),
        disposition: 'UNKNOWN',
        status: 'alive',
      });
      setCreateModalOpen(false);
      setNewNpcName('');
    } catch {
      // erro já é tratado pelo store
    }
  }, [createNpc, activeCampaignId, newNpcName]);

  if (!activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col items-center justify-center p-6">
        <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-8 text-center">
          <div className="dm-text-muted dm-text-sm">Selecione uma Campanha</div>
          <div className="dm-text-xs dm-text-muted mt-1">
            Escolha uma campanha para gerenciar NPCs.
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
          <h2 className="dm-font-display dm-text-base dm-text-primary">Wiki de NPCs</h2>
          {npcs.length === 0 && (
            <span className="dm-text-[10px] dm-text-muted">Nenhum NPC ainda. Crie o primeiro!</span>
          )}
        </div>
        <div className="dm-flex dm-items-center gap-2">
          <Button
            variant="primary-gold"
            size="sm"
            onClick={() => setCreateModalOpen(true)}
            disabled={isLoading}
          >
            Novo NPC
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Esquerda: Catálogo Virtualizado */}
        <div className="dm-border-subtle w-96 shrink-0 border-r">
          <NpcCatalog onSelect={handleSelectNpc} />
        </div>

        {/* Centro: Dossiê do NPC */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {isLoading ? (
            <div className="dm-text-muted dm-text-xs py-20 text-center">Carregando NPCs...</div>
          ) : npcs.length === 0 ? (
            <div className="dm-flex dm-flex-col dm-items-center dm-justify-center dm-text-center py-20">
              <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-8 text-center">
                <div className="dm-text-muted dm-text-sm">Nenhum NPC nesta campanha</div>
                <div className="dm-text-xs dm-text-muted mt-1">
                  Use o botão "+ Novo NPC" para criar o primeiro personagem.
                </div>
              </div>
            </div>
          ) : (
            <NpcDossier />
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
              <h3 className="dm-font-display dm-text-base dm-text-primary">Novo NPC</h3>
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
                handleCreateNpc();
              }}
              className="space-y-4"
            >
              <div className="flex flex-col gap-1">
                <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
                  Nome do NPC
                </label>
                <Input
                  value={newNpcName}
                  onChange={(e) => setNewNpcName(e.target.value)}
                  placeholder="Ex: Garrick, o Ferreiro"
                />
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setCreateModalOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="primary-gold"
                  size="sm"
                  onClick={handleCreateNpc}
                  disabled={!newNpcName.trim()}
                >
                  Criar NPC
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

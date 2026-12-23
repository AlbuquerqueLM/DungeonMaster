/* ============================================================================
   DungeonMaster — CampaignHub (Passo 07/50)
   Tela de boas-vindas com galeria de campanhas e botão de criar nova.
   ============================================================================ */

import React from 'react';
import { Button, EmptyState, Modal } from '@shared/components/ui';
import { CampaignSummary } from '@core/campaigns';
import { CampaignCard } from './CampaignCard';
import { CampaignFormModal } from './CampaignFormModal';
import { ImportDmpackModal } from '@modules/pack_manager';

interface CampaignHubProps {
  campaigns: CampaignSummary[];
  activeCampaignId: string | null;
  onCreate: () => void;
  onCreateDemo: () => void;
  onEdit: (campaign: CampaignSummary) => void;
  onDelete: (campaign: CampaignSummary) => void;
  onSelect: (campaign: CampaignSummary) => void;
  onImported: (newCampaignId: string) => void;
}

export function CampaignHub({
  campaigns,
  activeCampaignId,
  onCreate,
  onCreateDemo,
  onEdit,
  onDelete,
  onSelect,
  onImported,
}: CampaignHubProps) {
  const [editingCampaign, setEditingCampaign] = React.useState<CampaignSummary | null>(null);
  const [deletingCampaign, setDeletingCampaign] = React.useState<CampaignSummary | null>(null);
  const [importing, setImporting] = React.useState(false);

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="dm-font-display dm-text-3xl dm-text-primary mb-2">Minhas Campanhas</h1>
            <p className="dm-text-secondary">
              Selecione uma campanha para começar ou crie uma nova.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="primary-gold" size="lg" onClick={onCreate} leftIcon="⚔️">
              Nova Campanha
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={onCreateDemo}
              leftIcon="🎲"
              className="dm-bg-elevated hover:dm-bg-interactive dm-text-secondary hover:dm-text-primary"
            >
              Criar Campanha de Demonstração
            </Button>
            <Button variant="outline" size="lg" onClick={() => setImporting(true)} leftIcon="📦">
              Importar Campanha (.dmpack)
            </Button>
          </div>
        </div>

        {campaigns.length === 0 ? (
          <EmptyState
            icon="🏰"
            title="Nenhuma campanha ainda"
            description="Crie sua primeira campanha para começar a jogar."
            action={
              <Button variant="primary-gold" size="sm" onClick={onCreate}>
                Criar Campanha
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {campaigns.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                isActive={campaign.id === activeCampaignId}
                onSelect={() => onSelect(campaign)}
                onEdit={() => setEditingCampaign(campaign)}
                onDelete={() => setDeletingCampaign(campaign)}
              />
            ))}
          </div>
        )}
      </div>

      <CampaignFormModal
        open={!!editingCampaign}
        onClose={() => setEditingCampaign(null)}
        campaign={editingCampaign}
        onSave={(campaign) => {
          setEditingCampaign(null);
          onEdit(campaign);
        }}
      />

      <ImportDmpackModal
        open={importing}
        onClose={() => setImporting(false)}
        onImported={onImported}
      />

      <Modal
        open={!!deletingCampaign}
        onClose={() => setDeletingCampaign(null)}
        title="Excluir Campanha"
      >
        <p className="dm-text-secondary mb-4">
          Tem certeza que deseja excluir a campanha "<strong>{deletingCampaign?.name}</strong>"?
          Esta ação não pode ser desfeita e todos os dados associados serão removidos.
        </p>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setDeletingCampaign(null)}>
            Cancelar
          </Button>
          <Button
            variant="danger-crimson"
            onClick={() => {
              onDelete(deletingCampaign!);
              setDeletingCampaign(null);
            }}
          >
            Sim, excluir
          </Button>
        </div>
      </Modal>
    </div>
  );
}

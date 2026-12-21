/* ============================================================================
   DungeonMaster — Campaign Page (Passo 07/50)
   Tela principal do módulo Campanha com hub de seleção e criação.
   ============================================================================ */

import { useEffect, useCallback } from 'react';
import { useCampaignStore, listCampaigns } from '@core/campaigns';
import { CampaignHub } from './components/CampaignHub';
import type { CampaignSummary } from '@core/campaigns';

export function CampaignPage() {
  const { activeCampaignId, campaigns, setActiveCampaign, setCampaigns } = useCampaignStore();

  // Carrega campanhas do backend
  useEffect(() => {
    const loadCampaigns = async () => {
      try {
        const response = await listCampaigns();
        setCampaigns(response.campaigns as never);
      } catch (err) {
        console.error('Erro ao carregar campanhas:', err);
      }
    };
    loadCampaigns();
  }, [setCampaigns]);

  // Handler para selecionar campanha
  const handleSelectCampaign = useCallback(
    (campaign: CampaignSummary) => {
      setActiveCampaign(campaign.id);
    },
    [setActiveCampaign]
  );

  // Handler para editar campanha (abre modal)
  const handleEditCampaign = useCallback(
    (campaign: CampaignSummary) => {
      // Em uma implementação completa, abriríamos o formulário de edição
      // Por enquanto, apenas selecionamos a campanha
      setActiveCampaign(campaign.id);
    },
    [setActiveCampaign]
  );

  // Handler para excluir campanha
  const handleDeleteCampaign = useCallback(
    (campaign: CampaignSummary) => {
      if (
        !window.confirm(
          `Tem certeza que deseja excluir "${campaign.name}"? Esta ação não pode ser desfeita.`
        )
      ) {
        return;
      }
      try {
        setCampaigns(campaigns.filter((c) => c.id !== campaign.id) as never);
        if (activeCampaignId === campaign.id) {
          setActiveCampaign(null);
        }
      } catch (err) {
        console.error('Erro ao excluir campanha:', err);
        alert('Erro ao excluir campanha.');
      }
    },
    [campaigns, setCampaigns, activeCampaignId, setActiveCampaign]
  );

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
      <CampaignHub
        campaigns={campaigns}
        activeCampaignId={activeCampaignId}
        onCreate={() => {
          // Abre o formulário de criação (já integrado no CampaignHub)
        }}
        onEdit={handleEditCampaign}
        onDelete={handleDeleteCampaign}
        onSelect={handleSelectCampaign}
      />
    </div>
  );
}

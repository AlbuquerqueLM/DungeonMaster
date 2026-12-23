/* ============================================================================
   DungeonMaster — Campaign Dashboard Page (Passo 08/50)
   Tela do dashboard com telemetria da campanha, scratchpad persistente
   e checklist de sessão.
   ============================================================================ */

import { useEffect, useCallback, useState } from 'react';
import {
  useCampaignStore,
  listCampaigns,
  getCampaignDashboard,
  getSystemHealth,
  DashboardSummaryDto,
  SystemHealthDto,
} from '@core/campaigns';
import { DashboardWidget } from './components/DashboardWidget';
import { ScratchpadEditor } from './components/ScratchpadEditor';
import { SessionChecklist } from './components/SessionChecklist';
import { Card, CardHeader, Button } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import { CampaignHub } from './components/CampaignHub';
import { ImportDmpackModal } from '@modules/pack_manager';

export function CampaignPage() {
  const { activeCampaignId, campaigns, setActiveCampaign, setCampaigns } = useCampaignStore();

  const [dashboard, setDashboard] = useState<DashboardSummaryDto | null>(null);
  const [systemHealth, setSystemHealth] = useState<SystemHealthDto | null>(null);
  const [scratchpadContent, setScratchpadContent] = useState('');
  const [importingEmpty, setImportingEmpty] = useState(false);

  // Carrega campanhas do backend
  const loadCampaigns = useCallback(async () => {
    try {
      const response = await listCampaigns();
      setCampaigns(response.campaigns);
    } catch (err) {
      console.error('Erro ao carregar campanhas:', err);
    }
  }, [setCampaigns]);

  // Cria campanha de demonstração pré-populada (Quick-Start)
  const createDemoCampaign = useCallback(async () => {
    try {
      // TODO: Chamar IPC create_demo_campaign quando backend estiver disponível
      // Por enquanto, simula criação e recarrega lista
      await new Promise((resolve) => setTimeout(resolve, 800));
      loadCampaigns();
    } catch (err) {
      console.error('Erro ao criar campanha de demonstração:', err);
    }
  }, [loadCampaigns]);

  // Carrega dashboard da campanha ativa
  const loadDashboard = useCallback(async (campaignId: string) => {
    try {
      const [dash, health] = await Promise.all([
        getCampaignDashboard(campaignId),
        getSystemHealth(),
      ]);
      setDashboard(dash);
      setSystemHealth(health);
      setScratchpadContent('');
    } catch (err) {
      console.error('Erro ao carregar dashboard:', err);
    }
  }, []);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  useEffect(() => {
    if (activeCampaignId) {
      loadDashboard(activeCampaignId);
    } else {
      setDashboard(null);
      setSystemHealth(null);
    }
  }, [activeCampaignId, loadDashboard]);

  // Seleção é tratada pelo CampaignHub

  if (campaigns.length === 0 && !activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="dm-font-display dm-text-3xl dm-text-primary mb-2">DungeonMaster</h1>
              <p className="dm-text-secondary">Bem-vindo ao seu hub de campanhas de RPG.</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="primary-gold"
                size="lg"
                onClick={() => {
                  // TODO: Abrir modal de criação
                }}
                leftIcon="⚔️"
              >
                Nova Campanha
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={createDemoCampaign}
                leftIcon="🎲"
                className="dm-bg-elevated hover:dm-bg-interactive dm-text-secondary hover:dm-text-primary"
              >
                Criar Campanha de Demonstração
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => setImportingEmpty(true)}
                leftIcon="📦"
              >
                Importar Campanha (.dmpack)
              </Button>
            </div>
          </div>
          <div className="dm-bg-slate dm-border-subtle dm-shadow flex flex-col items-center justify-center rounded-lg border p-12 text-center">
            <div className="dm-bg-elevated dm-border-subtle mb-4 flex h-16 w-16 items-center justify-center rounded-full border">
              <span className="dm-accent-gold h-8 w-8">🏰</span>
            </div>
            <h3 className="dm-font-display dm-text-lg dm-text-primary mb-2">
              Nenhuma campanha ainda
            </h3>
            <p className="dm-text-secondary dm-text-center mb-6 max-w-sm">
              Crie sua primeira campanha para começar a jogar.
            </p>
          </div>

          <ImportDmpackModal
            open={importingEmpty}
            onClose={() => setImportingEmpty(false)}
            onImported={() => {
              setImportingEmpty(false);
              loadCampaigns();
            }}
          />
        </div>
      </div>
    );
  }

  const activeCampaign = campaigns.find((c) => c.id === activeCampaignId);

  if (!activeCampaign || !dashboard) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="dm-font-display dm-text-3xl dm-text-primary mb-2">
                Selecione uma Campanha
              </h1>
              <p className="dm-text-secondary">Escolha uma campanha para abrir o dashboard.</p>
            </div>
          </div>
          <CampaignHub
            campaigns={campaigns}
            activeCampaignId={activeCampaignId}
            onCreate={() => {
              // TODO: Abrir modal de criação
            }}
            onCreateDemo={createDemoCampaign}
            onEdit={(campaign) => {
              setActiveCampaign(campaign.id);
            }}
            onDelete={() => {
              // TODO: Implementar exclusão via IPC delete_campaign
            }}
            onSelect={(campaign) => {
              setActiveCampaign(campaign.id);
            }}
            onImported={(newCampaignId) => {
              setActiveCampaign(newCampaignId);
              loadCampaigns();
            }}
          />
        </div>
      </div>
    );
  }

  const { campaign, recent_recent, active_battle, current_map } = dashboard;

  const { data: healthData } = systemHealth || { data: null };

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
      {/* Cabeçalho */}
      <header className="dm-bg-elevated dm-border-subtle flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveCampaign(null)}
            className="dm-text-muted hover:dm-text-primary p-1 transition-colors"
            aria-label="Voltar"
          >
            ←
          </button>
          <div>
            <h1 className="dm-font-display dm-text-lg dm-text-primary">{campaign.name}</h1>
            <p className="dm-text-xs dm-text-muted">
              {campaign.narrator} • {campaign.system_type}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => loadDashboard(activeCampaignId!)}>
            <RpgIcon name="game-icons:refresh" size="sm" variant="default" />
            Atualizar
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-hidden">
        {/* Telemetria e Status do Sistema */}
        <div className="overflow-y-auto p-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <DashboardWidget
              title="Fichas"
              value={campaign.sheets_count}
              label="Character sheets"
              icon="📄"
            />
            <DashboardWidget
              title="NPCs"
              value={campaign.npcs_count}
              label="Personagens não-jogadores"
              icon="👥"
            />
            <DashboardWidget
              title="Missões Ativas"
              value={campaign.quests_active_count}
              label="Em andamento"
              icon="🎯"
            />
            <DashboardWidget
              title="Missões Concluídas"
              value={campaign.quests_completed_count}
              label="Finalizadas"
              icon="✅"
            />
            <DashboardWidget
              title="Locais"
              value={campaign.locations_count}
              label="Cenários mapeados"
              icon="🗺️"
            />
            <DashboardWidget
              title="Mapas/Grids"
              value={campaign.maps_count}
              label="Táticos e gerais"
              icon="🗺️"
            />
            <DashboardWidget
              title="Batalhas"
              value={campaign.battles_count}
              label="Combates registrados"
              icon="⚔️"
            />
            <DashboardWidget
              title="Status Sistema"
              value={healthData ? 'Online' : 'Indisp.'}
              label={
                healthData
                  ? `SQLite ${healthData.sqlite_wal_mode ? 'WAL' : 'journal'}`
                  : 'Carregando...'
              }
              icon="🖥️"
            />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {/* Atividade Recente */}
            <Card>
              <CardHeader
                title="Atividade Recente"
                subtitle="Últimas atualizações na campanha"
                icon="🕒"
              />
              <div className="space-y-3">
                {recent_recent.length === 0 ? (
                  <div className="dm-text-xs dm-text-muted py-4 text-center">
                    Nenhuma atividade recente.
                  </div>
                ) : (
                  recent_recent.map(
                    (activity: {
                      id: string;
                      name: string;
                      entity_type: string;
                      updated_at: string;
                    }) => (
                      <div
                        key={activity.id}
                        className="border-subtle/50 flex items-center gap-3 border-b py-2 last:border-0"
                      >
                        <Badge variant="slate" className="dm-text-xs">
                          {activity.entity_type}
                        </Badge>
                        <div className="flex-1">
                          <div className="dm-text-sm dm-text-primary">{activity.name}</div>
                          <div className="dm-text-xs dm-text-muted">
                            {new Date(activity.updated_at).toLocaleString('pt-BR')}
                          </div>
                        </div>
                      </div>
                    )
                  )
                )}
              </div>
            </Card>

            {/* Batalha Ativa e Mapa */}
            <div className="grid gap-4 lg:col-span-2 lg:grid-cols-2">
              {active_battle ? (
                <Card>
                  <CardHeader
                    title="Batalha Ativa"
                    subtitle={`Round ${active_battle.current_round}`}
                    icon="⚔️"
                  />
                  <div className="dm-text-sm dm-text-primary">{active_battle.name}</div>
                  <div className="dm-text-xs dm-text-muted mt-1">
                    {active_battle.combatants_count} combatentes
                  </div>
                </Card>
              ) : (
                <Card>
                  <CardHeader title="Sem Batalha Ativa" icon="🕊️" />
                  <div className="dm-text-sm dm-text-muted">
                    Nenhum combate em andamento no momento.
                  </div>
                </Card>
              )}
              {current_map ? (
                <Card>
                  <CardHeader title="Mapa Atual" icon="🗺️" />
                  <div className="dm-text-sm dm-text-primary">{current_map.name}</div>
                  <div className="dm-text-xs dm-text-muted mt-1">{current_map.map_type}</div>
                </Card>
              ) : (
                <Card>
                  <CardHeader title="Sem Mapa Selecionado" icon="📭" />
                  <div className="dm-text-sm dm-text-muted">Nenhum mapa vinculado atualmente.</div>
                </Card>
              )}
            </div>
          </div>

          {/* Scratchpad e Checklist lado a lado */}
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <div className="lg:col-span-1">
              <ScratchpadEditor campaignId={campaign.id} initialContent={scratchpadContent} />
            </div>
            <div className="lg:col-span-1">
              <SessionChecklist campaignId={campaign.id} initialItems={[]} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   DungeonMaster — Página Missões (Quests) (Passo 13/50 + Passo 14/50)
   Quadro Kanban multi-colunas para gerenciar missões da party, com
   drag-and-drop (dnd-kit), filtros avançados, ordenação persistida
   (fractional indexing) e detalhamento completo de missão via modal imersivo.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import {
  listQuests,
  createQuest,
  updateQuest,
  useQuestStore,
  questDtoToQuest,
  QuestKanbanBoard,
  QuestFilters,
  QuestCreateModal,
  QuestDetailModal,
  type Quest,
  type QuestStatus,
  type QuestPriority,
  type QuestDifficulty,
  type QuestViewMode,
  type CreateQuestCommand,
  type UpdateQuestCommand,
} from '.';
import { EmptyState } from '@shared/components/ui';
import { Button } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';

export function QuestsPage() {
  const { activeCampaignId, setActiveCampaign, campaigns } = useCampaignStore();

  const {
    quests,
    filters,
    setQuests,
    setLoading,
    addQuest,
    updateQuest: updateQuestStore,
    setFilters,
    setQuery,
    selectedQuestDetail,
    setSelectedQuestDetail,
    clearSelectedQuestDetail,
    getFilteredQuests,
    clear,
  } = useQuestStore();

  const [isCreating, setIsCreating] = useState(false);

  const loadQuests = useCallback(async () => {
    if (!activeCampaignId) return;
    try {
      setLoading(true);
      const response = await listQuests(activeCampaignId);
      setQuests(response.quests.map(questDtoToQuest));
    } catch (err) {
      console.error('Erro ao carregar missões:', err);
    } finally {
      setLoading(false);
    }
  }, [activeCampaignId, setLoading, setQuests]);

  const handleCreateQuest = useCallback(
    async (input: {
      title: string;
      status: QuestStatus;
      priority?: QuestPriority;
      difficulty?: QuestDifficulty;
    }) => {
      if (!activeCampaignId) return;
      try {
        const createPayload: {
          campaign_id: string;
          title: string;
          status: QuestStatus;
          priority?: QuestPriority;
          difficulty?: QuestDifficulty;
        } = {
          campaign_id: activeCampaignId,
          title: input.title,
          status: input.status,
        };
        if (input.priority !== undefined) createPayload.priority = input.priority;
        if (input.difficulty !== undefined) createPayload.difficulty = input.difficulty;
        const response = await createQuest(createPayload as unknown as CreateQuestCommand);
        addQuest(questDtoToQuest(response.quest));
        setIsCreating(false);
      } catch (err) {
        console.error('Erro ao criar missão:', err);
      }
    },
    [activeCampaignId, addQuest]
  );

  const handleUpdateQuest = useCallback(
    async (questId: string, updates: Partial<Quest>) => {
      try {
        await updateQuest({ id: questId, ...updates } as unknown as UpdateQuestCommand);
        const updated = quests.find((q) => q.id === questId);
        if (updated) {
          updateQuestStore(questId, { ...updated, ...updates });
          // Se a quest detalhada está aberta, atualiza o campo correspondente
          if (selectedQuestDetail?.id === questId) {
            setSelectedQuestDetail({ ...selectedQuestDetail, ...updates });
          }
        }
      } catch (err) {
        console.error('Erro ao atualizar missão:', err);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [quests, updateQuestStore, selectedQuestDetail?.id, setSelectedQuestDetail]
  );

  const handleToggleStatus = useCallback(
    (s: QuestStatus) =>
      setFilters({
        status: filters.status.includes(s)
          ? filters.status.filter((x) => x !== s)
          : [...filters.status, s],
      }),
    [filters.status, setFilters]
  );

  const handleTogglePriority = useCallback(
    (p: QuestPriority) =>
      setFilters({
        priority: filters.priority.includes(p)
          ? filters.priority.filter((x) => x !== p)
          : [...filters.priority, p],
      }),
    [filters.priority, setFilters]
  );

  const handleToggleDifficulty = useCallback(
    (d: QuestDifficulty) =>
      setFilters({
        difficulty: filters.difficulty.includes(d)
          ? filters.difficulty.filter((x) => x !== d)
          : [...filters.difficulty, d],
      }),
    [filters.difficulty, setFilters]
  );

  // Abrir detalhamento da missão (clique no card)
  const handleOpenQuestDetail = useCallback(
    async (questId: string) => {
      const existing = quests.find((q) => q.id === questId);
      if (!existing) return;
      setSelectedQuestDetail(null); // reset para forçar recarregamento
      const { getQuestDetails } = await import('./ipc');
      try {
        const response = await getQuestDetails(questId);
        setSelectedQuestDetail(response.quest);
      } catch (err) {
        console.error('Erro ao carregar detalhes:', err);
        // Fallback: exibe o resumo do Kanban
        setSelectedQuestDetail({
          id: existing.id,
          campaign_id: existing.campaign_id,
          title: existing.title,
          status: existing.status,
          priority: existing.priority,
          difficulty: existing.difficulty,
          description: null,
          objectives_json: '[]',
          objectives_completed: existing.objectives_completed,
          objectives_total: existing.objectives_total,
          positive_consequences: null,
          negative_consequences: null,
          rewards_json: '{}',
          faction_or_patron: existing.faction_or_patron,
          icon_name: existing.icon_name,
          sort_order: existing.sort_order,
          archived_at: null,
          outcome_notes: null,
          outcome_resolved_at: null,
          resolution_status: null,
          linked_entities_json: '[]',
          linked_entities: [],
          outcome_history: [],
          created_at: existing.created_at,
          updated_at: existing.updated_at,
        });
      }
    },
    [quests, setSelectedQuestDetail]
  );

  useEffect(() => {
    if (activeCampaignId) {
      loadQuests();
    } else {
      clear();
      clearSelectedQuestDetail();
    }
  }, [activeCampaignId, loadQuests, clear, clearSelectedQuestDetail]);

  const activeCampaign = campaigns.find((c) => c.id === activeCampaignId);
  const campaignName = activeCampaign?.name || '';
  const filteredQuests = getFilteredQuests();
  const totalQuests = filteredQuests.length;

  if (campaigns.length === 0 && !activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="dm-font-display dm-text-3xl dm-text-primary mb-2">Missões</h1>
              <p className="dm-text-secondary">Quadro Kanban de missões da campanha.</p>
            </div>
          </div>
          <EmptyState
            icon="🎯"
            title="Nenhuma campanha ainda"
            description="Crie sua primeira campanha para começar a gerenciar missões."
          />
        </div>
      </div>
    );
  }

  if (!activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-8 flex flex-col gap-6">
            <div>
              <h1 className="dm-font-display dm-text-3xl dm-text-primary mb-2">Missões</h1>
              <p className="dm-text-secondary">Selecione uma campanha para acessar suas missões.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {campaigns.map((campaign) => (
                <div
                  key={campaign.id}
                  className="dm-bg-slate dm-border-subtle hover:dm-shadow-lg cursor-pointer rounded-lg border p-5 transition-all"
                  onClick={() => setActiveCampaign(campaign.id)}
                >
                  <h3 className="dm-font-display dm-text-lg dm-text-primary">{campaign.name}</h3>
                  <p className="dm-text-sm dm-text-muted">{campaign.narrator}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dm-bg-obsidian relative flex h-full w-full flex-col overflow-hidden">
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
            <h1 className="dm-font-display dm-text-lg dm-text-primary">Missões — {campaignName}</h1>
            <p className="dm-text-xs dm-text-muted">
              Quadro Kanban de missões com arrastar e soltar.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadQuests} leftIcon="🔄">
            Atualizar
          </Button>
          <Button variant="outline" size="sm" onClick={() => setIsCreating(true)} leftIcon="✚">
            Nova Missão
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-hidden">
        <QuestFilters
          filters={filters}
          totalQuests={totalQuests}
          onQueryChange={setQuery}
          onToggleStatus={handleToggleStatus}
          onTogglePriority={handleTogglePriority}
          onToggleDifficulty={handleToggleDifficulty}
          onToggleIncludeArchived={() => setFilters({ includeArchived: !filters.includeArchived })}
          onSetViewMode={(vm: QuestViewMode) => setFilters({ viewMode: vm })}
          onClearFilters={() =>
            setFilters({
              query: '',
              status: [],
              priority: [],
              difficulty: [],
              includeArchived: false,
            })
          }
        />

        <div className="flex-1 overflow-hidden">
          {filteredQuests.length === 0 ? (
            <div className="flex h-full items-center justify-center p-6">
              <EmptyState
                icon="📭"
                title="Nenhuma missão encontrada"
                description="Crie sua primeira missão ou ajuste os filtros."
              />
            </div>
          ) : filters.viewMode === 'kanban' ? (
            <QuestKanbanBoard
              quests={filteredQuests}
              onQuestClick={handleOpenQuestDetail}
              onQuestUpdate={handleUpdateQuest}
            />
          ) : (
            <div className="overflow-y-auto p-4">
              <div className="space-y-2">
                {filteredQuests.map((quest) => (
                  <div
                    key={quest.id}
                    onClick={() => handleOpenQuestDetail(quest.id)}
                    className="dm-bg-slate dm-border-subtle hover:border-gold/50 group cursor-pointer rounded-lg border p-3 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <RpgIcon
                          name={quest.icon_name ?? 'game-icons:quest-flag'}
                          size="xs"
                          variant="default"
                        />
                        <span className="dm-text-sm dm-text-primary flex-1 truncate font-medium">
                          {quest.title}
                        </span>
                      </div>
                      <Badge variant="slate" className="dm-text-[10px]">
                        {quest.status}
                      </Badge>
                    </div>
                    <div className="mt-1 flex items-center gap-3">
                      <Badge
                        variant={quest.priority === 'URGENT' ? 'crimson' : 'slate'}
                        className="dm-text-[10px]"
                      >
                        {quest.priority}
                      </Badge>
                      <span className="dm-text-[10px] dm-text-muted">
                        {quest.objectives_completed}/{quest.objectives_total} objetivos
                      </span>
                      {quest.faction_or_patron && (
                        <span className="dm-text-[10px] dm-text-muted">
                          • {quest.faction_or_patron}
                        </span>
                      )}
                    </div>
                    <div className="bg-slate/50 mt-1 h-1.5 w-full overflow-hidden rounded-full">
                      <div
                        className="bg-gold/50 h-full"
                        style={{
                          width:
                            quest.objectives_total > 0
                              ? `${Math.round((quest.objectives_completed / quest.objectives_total) * 100)}%`
                              : '0%',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {isCreating && (
        <QuestCreateModal
          isOpen={isCreating}
          onClose={() => setIsCreating(false)}
          onCreate={handleCreateQuest}
        />
      )}

      {selectedQuestDetail && (
        <QuestDetailModal
          questId={selectedQuestDetail.id}
          isOpen={!!selectedQuestDetail}
          onClose={() => setSelectedQuestDetail(null)}
          onQuestUpdated={(updated) => {
            setSelectedQuestDetail(updated);
            // Atualiza a lista do Kanban
            setQuests(
              useQuestStore
                .getState()
                .quests.map((q) => (q.id === updated.id ? questDtoToQuest(updated) : q))
            );
          }}
        />
      )}
    </div>
  );
}

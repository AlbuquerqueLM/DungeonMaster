/* ============================================================================
   DungeonMaster — Store de Missões (Quests) (Passo 13/50 + Passo 14/50)
   Zustand store para estado reativo do Kanban de missões: lista, filtros,
   seleção, modo de visualização, cache otimista e detalhe da missão.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  Quest,
  QuestDetailDto,
  QuestDifficulty,
  QuestFiltersState,
  QuestPriority,
  QuestStatus,
  QuestViewMode,
  QuestSummaryDto,
} from './types';

export interface QuestStore {
  // Dados
  quests: Quest[];
  isLoading: boolean;

  // Detalhe da missão aberta no modal
  selectedQuestDetail: QuestDetailDto | null;

  // Filtros
  filters: QuestFiltersState;

  // Seleção
  selectedQuestId: string | null;
  hoveredQuestId: string | null;

  // Modo otimista (undo/redo de drag-and-drop)
  optimisticQuests: Quest[] | null;

  // Ações de dados
  setQuests: (quests: Quest[]) => void;
  setLoading: (loading: boolean) => void;
  addQuest: (quest: Quest) => void;
  updateQuest: (id: string, updates: Partial<Quest>) => void;
  removeQuest: (id: string) => void;
  moveQuest: (id: string, targetStatus: QuestStatus, newSortOrder: number) => void;

  // Filtros
  setFilters: (filters: Partial<QuestFiltersState>) => void;
  setQuery: (query: string) => void;
  toggleStatusFilter: (status: QuestStatus) => void;
  togglePriorityFilter: (priority: QuestPriority) => void;
  toggleDifficultyFilter: (difficulty: QuestDifficulty) => void;
  toggleIncludeArchived: () => void;
  setViewMode: (viewMode: QuestViewMode) => void;
  clearFilters: () => void;

  // Seleção
  setSelectedQuestId: (id: string | null) => void;
  setHoveredQuestId: (id: string | null) => void;

  // Detalhe da missão
  setSelectedQuestDetail: (detail: QuestDetailDto | null) => void;
  setQuestDetail: (detail: QuestDetailDto) => void;
  clearSelectedQuestDetail: () => void;

  // Otimismo
  startOptimisticUpdate: () => void;
  commitOptimisticUpdate: () => void;
  rollbackOptimisticUpdate: () => void;

  // Derivados
  getFilteredQuests: () => Quest[];
  getQuestsByStatus: (status: QuestStatus) => Quest[];

  clear: () => void;
}

const DEFAULT_FILTERS: QuestFiltersState = {
  query: '',
  status: [],
  priority: [],
  difficulty: [],
  includeArchived: false,
  viewMode: 'kanban',
};

export const useQuestStore = create<QuestStore>()(
  immer((set, get) => ({
    quests: [],
    isLoading: false,
    filters: DEFAULT_FILTERS,
    selectedQuestDetail: null,
    selectedQuestId: null,
    hoveredQuestId: null,
    optimisticQuests: null,

    setQuests: (quests) => set({ quests }),

    setLoading: (loading) => set({ isLoading: loading }),

    addQuest: (quest) =>
      set((state) => {
        state.quests = [...state.quests, quest];
      }),

    updateQuest: (id, updates) =>
      set((state) => {
        const idx = state.quests.findIndex((q) => q.id === id);
        if (idx >= 0) {
          state.quests[idx] = { ...state.quests[idx], ...updates } as Quest;
        }
      }),

    removeQuest: (id) =>
      set((state) => {
        state.quests = state.quests.filter((q) => q.id !== id);
        if (state.selectedQuestId === id) {
          state.selectedQuestId = null;
        }
      }),

    moveQuest: (id, targetStatus, newSortOrder) =>
      set((state) => {
        const quest = state.quests.find((q) => q.id === id);
        if (!quest) return;
        quest.status = targetStatus;
        quest.sort_order = newSortOrder;
        quest.updated_at = new Date().toISOString();
      }),

    setFilters: (partial) =>
      set((state) => {
        state.filters = { ...state.filters, ...partial };
      }),

    setQuery: (query) =>
      set((state) => {
        state.filters.query = query;
      }),

    toggleStatusFilter: (status) =>
      set((state) => {
        const idx = state.filters.status.indexOf(status);
        if (idx >= 0) {
          state.filters.status.splice(idx, 1);
        } else {
          state.filters.status.push(status);
        }
      }),

    togglePriorityFilter: (priority) =>
      set((state) => {
        const idx = state.filters.priority.indexOf(priority);
        if (idx >= 0) {
          state.filters.priority.splice(idx, 1);
        } else {
          state.filters.priority.push(priority);
        }
      }),

    toggleDifficultyFilter: (difficulty) =>
      set((state) => {
        const idx = state.filters.difficulty.indexOf(difficulty);
        if (idx >= 0) {
          state.filters.difficulty.splice(idx, 1);
        } else {
          state.filters.difficulty.push(difficulty);
        }
      }),

    toggleIncludeArchived: () =>
      set((state) => {
        state.filters.includeArchived = !state.filters.includeArchived;
      }),

    setViewMode: (viewMode) =>
      set((state) => {
        state.filters.viewMode = viewMode;
      }),

    clearFilters: () => set({ filters: DEFAULT_FILTERS }),

    setSelectedQuestId: (id) => set({ selectedQuestId: id }),

    setHoveredQuestId: (id) => set({ hoveredQuestId: id }),

    setSelectedQuestDetail: (detail) => set({ selectedQuestDetail: detail }),

    setQuestDetail: (detail) => set({ selectedQuestDetail: detail }),

    clearSelectedQuestDetail: () => set({ selectedQuestDetail: null }),

    startOptimisticUpdate: () =>
      set((state) => {
        state.optimisticQuests = [...state.quests];
      }),

    commitOptimisticUpdate: () =>
      set((state) => {
        state.optimisticQuests = null;
      }),

    rollbackOptimisticUpdate: () =>
      set((state) => {
        if (state.optimisticQuests) {
          state.quests = state.optimisticQuests;
        }
        state.optimisticQuests = null;
      }),

    getFilteredQuests: () => {
      const { quests, filters } = get();
      const query = filters.query.toLowerCase();
      const statusFilter = filters.status;
      const priorityFilter = filters.priority;
      const difficultyFilter = filters.difficulty;
      const includeArchived = filters.includeArchived;

      return quests.filter((q) => {
        if (!includeArchived && q.status === 'ARCHIVED') return false;
        if (statusFilter.length > 0 && !statusFilter.includes(q.status)) return false;
        if (priorityFilter.length > 0 && !priorityFilter.includes(q.priority)) return false;
        if (difficultyFilter.length > 0 && !difficultyFilter.includes(q.difficulty)) return false;
        if (query && !q.title.toLowerCase().includes(query)) return false;
        return true;
      });
    },

    getQuestsByStatus: (status) => {
      const { quests } = get();
      return quests.filter((q) => q.status === status).sort((a, b) => a.sort_order - b.sort_order);
    },

    clear: () =>
      set({
        quests: [],
        isLoading: false,
        filters: DEFAULT_FILTERS,
        selectedQuestDetail: null,
        selectedQuestId: null,
        hoveredQuestId: null,
        optimisticQuests: null,
      }),
  }))
);

/* --------------------------------------------------------------------------  
   Conversão do DTO do backend para o modelo do store.
   -------------------------------------------------------------------------- */

export function questDtoToQuest(dto: QuestSummaryDto): Quest {
  return {
    id: dto.id,
    campaign_id: dto.campaign_id,
    title: dto.title,
    status: dto.status,
    priority: dto.priority,
    difficulty: dto.difficulty,
    description: null,
    objectives_json: '[]',
    objectives_completed: dto.objectives_completed,
    objectives_total: dto.objectives_total,
    positive_consequences: null,
    negative_consequences: null,
    rewards_json: '{}',
    faction_or_patron: dto.faction_or_patron ?? null,
    icon_name: dto.icon_name ?? null,
    sort_order: dto.sort_order,
    archived_at: null,
    outcome_notes: null,
    outcome_resolved_at: null,
    resolution_status: null,
    linked_entities_json: '[]',
    created_at: dto.updated_at,
    updated_at: dto.updated_at,
  } as Quest;
}

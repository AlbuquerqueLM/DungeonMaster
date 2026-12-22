/* ============================================================================
   DungeonMaster — Tipos de Missões (Quests) (Passo 13/50)
   Contratos TypeScript espelhando o backend Rust e o modelo de dados do Kanban.
   ============================================================================ */

export type QuestStatus =
  'BACKLOG' | 'ACTIVE' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'ARCHIVED';

export type QuestPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type QuestDifficulty = 'TRIVIAL' | 'EASY' | 'MODERATE' | 'HARD' | 'DEADLY';

export interface QuestStatusConfig {
  id: QuestStatus;
  label: string;
  icon: string;
  color: string;
  collapsibleByDefault: boolean;
}

export interface QuestPriorityConfig {
  id: QuestPriority;
  label: string;
  color: string;
}

export interface QuestDifficultyConfig {
  id: QuestDifficulty;
  label: string;
  icon: string;
  color: string;
}

export interface Quest {
  id: string;
  campaign_id: string;
  title: string;
  status: QuestStatus;
  priority: QuestPriority;
  difficulty: QuestDifficulty;
  description: string | null;
  objectives_json: string;
  objectives_completed: number;
  objectives_total: number;
  positive_consequences: string | null;
  negative_consequences: string | null;
  rewards_json: string;
  faction_or_patron: string | null;
  icon_name: string | null;
  sort_order: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuestSummaryDto {
  id: string;
  campaign_id: string;
  title: string;
  status: QuestStatus;
  priority: QuestPriority;
  difficulty: QuestDifficulty;
  objectives_completed: number;
  objectives_total: number;
  faction_or_patron: string | null;
  icon_name: string | null;
  sort_order: number;
  updated_at: string;
}

export interface CreateQuestCommand {
  campaign_id: string;
  title: string;
  status?: QuestStatus;
  priority?: QuestPriority;
  difficulty?: QuestDifficulty;
  description?: string;
  faction_or_patron?: string;
  icon_name?: string;
}

export interface CreateQuestResponse {
  quest: Quest;
}

export interface GetQuestResponse {
  quest: Quest;
}

export interface ListQuestsResponse {
  quests: Quest[];
}

export interface UpdateQuestCommand {
  id: string;
  title?: string;
  status?: QuestStatus;
  priority?: QuestPriority;
  difficulty?: QuestDifficulty;
  description?: string;
  objectives_json?: string;
  objectives_completed?: number;
  objectives_total?: number;
  positive_consequences?: string;
  negative_consequences?: string;
  rewards_json?: string;
  faction_or_patron?: string;
  icon_name?: string;
  sort_order?: number;
}

export interface MoveReorderQuestCommand {
  id: string;
  target_status: QuestStatus;
  new_sort_order: number;
}

export interface MoveReorderQuestResponse {
  quest: Quest;
}

export interface QuickCreateQuestCommand {
  campaign_id: string;
  title: string;
  status: QuestStatus;
}

export interface QuickCreateQuestResponse {
  quest: Quest;
}

export interface DeleteQuestCommand {
  id: string;
}

/* --------------------------------------------------------------------------  
   Detalhamento de missão (Passo 14/50).
   -------------------------------------------------------------------------- */

export interface QuestLinkedEntity {
  entity_type: string; // 'npc' | 'location' | 'character'
  entity_id: string;
  name: string;
}

export interface QuestOutcomeHistory {
  id: string;
  quest_id: string;
  campaign_id: string;
  resolution_status: string;
  outcome_notes: string | null;
  applied_consequences_summary: string | null;
  session_timestamp: string;
  created_at: string;
}

export interface QuestDetailDto {
  id: string;
  campaign_id: string;
  title: string;
  status: QuestStatus;
  priority: QuestPriority;
  difficulty: QuestDifficulty;
  description: string | null;
  objectives_json: string;
  objectives_completed: number;
  objectives_total: number;
  positive_consequences: string | null;
  negative_consequences: string | null;
  rewards_json: string;
  faction_or_patron: string | null;
  icon_name: string | null;
  sort_order: number;
  archived_at: string | null;
  outcome_notes: string | null;
  outcome_resolved_at: string | null;
  resolution_status: string | null;
  linked_entities_json: string;
  linked_entities: QuestLinkedEntity[];
  outcome_history: QuestOutcomeHistory[];
  created_at: string;
  updated_at: string;
}

export interface UpdateQuestDetailsCommand {
  id: string;
  title?: string;
  status?: QuestStatus;
  priority?: QuestPriority;
  difficulty?: QuestDifficulty;
  description?: string;
  objectives_json?: string;
  objectives_completed?: number;
  objectives_total?: number;
  positive_consequences?: string;
  negative_consequences?: string;
  rewards_json?: string;
  faction_or_patron?: string;
  icon_name?: string;
  linked_entities_json?: string;
}

export interface ResolveQuestOutcomeCommand {
  id: string;
  resolution_status: QuestStatus;
  outcome_notes?: string;
  applied_consequences_summary?: string;
  session_timestamp?: string;
}

export interface QuestDetailResponse {
  quest: QuestDetailDto;
}

export interface UpdateQuestDetailsResponse {
  quest: QuestDetailDto;
}

export interface ResolveQuestOutcomeResponse {
  quest: QuestDetailDto;
}

export interface ListQuestsFilters {
  status?: QuestStatus[];
  priority?: QuestPriority[];
  difficulty?: QuestDifficulty[];
  query?: string;
  include_archived?: boolean;
}

/* --------------------------------------------------------------------------  
   Modo de visualização e estado de filtros.
   -------------------------------------------------------------------------- */

export type QuestViewMode = 'kanban' | 'list';

export interface QuestFiltersState {
  query: string;
  status: QuestStatus[];
  priority: QuestPriority[];
  difficulty: QuestDifficulty[];
  includeArchived: boolean;
  viewMode: QuestViewMode;
}

/* --------------------------------------------------------------------------  
   Erros de IPC.
   -------------------------------------------------------------------------- */

export interface DmError {
  code: string;
  message: string;
}

/* --------------------------------------------------------------------------  
   Configs estáticas de status, prioridade e dificuldade.
   -------------------------------------------------------------------------- */

export const QUEST_STATUSES: QuestStatusConfig[] = [
  {
    id: 'BACKLOG',
    label: 'Rumores & Ganchos',
    icon: 'game-icons:scroll',
    color: '#6B7280',
    collapsibleByDefault: false,
  },
  {
    id: 'ACTIVE',
    label: 'Disponíveis / Aceitas',
    icon: 'game-icons:quest-flag',
    color: '#10B981',
    collapsibleByDefault: false,
  },
  {
    id: 'IN_PROGRESS',
    label: 'Em Andamento',
    icon: 'game-icons:hourglass',
    color: '#6366F1',
    collapsibleByDefault: false,
  },
  {
    id: 'COMPLETED',
    label: 'Concluídas',
    icon: 'game-icons:check',
    color: '#10B981',
    collapsibleByDefault: false,
  },
  {
    id: 'FAILED',
    label: 'Falhas',
    icon: 'game-icons:skull',
    color: '#DC2626',
    collapsibleByDefault: true,
  },
  {
    id: 'ARCHIVED',
    label: 'Arquivadas',
    icon: 'game-icons:archive',
    color: '#9CA3AF',
    collapsibleByDefault: true,
  },
];

export const QUEST_PRIORITIES: QuestPriorityConfig[] = [
  { id: 'LOW', label: 'Baixa', color: '#10B981' },
  { id: 'MEDIUM', label: 'Média', color: '#6366F1' },
  { id: 'HIGH', label: 'Alta', color: '#F59E0B' },
  { id: 'URGENT', label: 'Crítica / Urgente', color: '#DC2626' },
];

export const QUEST_DIFFICULTIES: QuestDifficultyConfig[] = [
  { id: 'TRIVIAL', label: 'Trivial', icon: 'game-icons:dice-d4', color: '#10B981' },
  { id: 'EASY', label: 'Fácil', icon: 'game-icons:dice-d6', color: '#6366F1' },
  { id: 'MODERATE', label: 'Moderada', icon: 'game-icons:dice-d8', color: '#F59E0B' },
  { id: 'HARD', label: 'Difícil', icon: 'game-icons:dice-d10', color: '#DC2626' },
  { id: 'DEADLY', label: 'Mortal', icon: 'game-icons:dice-d20', color: '#7C3AED' },
];

export const DEFAULT_COLUMN_ORDER: QuestStatus[] = [
  'BACKLOG',
  'ACTIVE',
  'IN_PROGRESS',
  'COMPLETED',
  'FAILED',
  'ARCHIVED',
];

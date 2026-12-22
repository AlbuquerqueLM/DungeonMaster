// ============================================================================
// DungeonMaster — DTOs de Missões (Quests) (Passo 13/50)
// Comandos e respostas serializados via serde para IPC.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::quest::{
    CreateQuestInput, MoveReorderQuestInput, Quest, QuestDetailDto, QuestDto, QuickCreateQuestInput,
    ResolveQuestOutcomeInput, UpdateQuestDetailsInput, UpdateQuestInput,
};

/// Resposta de criação de missão.
#[derive(Debug, Clone, Serialize)]
pub struct CreateQuestResponse {
    pub quest: QuestDto,
}

/// Resposta de obtenção de missão.
#[derive(Debug, Clone, Serialize)]
pub struct GetQuestResponse {
    pub quest: QuestDto,
}

/// Resposta de listagem de missões de uma campanha.
#[derive(Debug, Clone, Serialize)]
pub struct ListQuestsResponse {
    pub quests: Vec<QuestSummaryDto>,
}

/// Resumo de missão para o Kanban.
#[derive(Debug, Clone, Serialize)]
pub struct QuestSummaryDto {
    pub id: String,
    pub campaign_id: String,
    pub title: String,
    pub status: String,
    pub priority: String,
    pub difficulty: String,
    pub objectives_completed: i32,
    pub objectives_total: i32,
    pub faction_or_patron: Option<String>,
    pub icon_name: Option<String>,
    pub sort_order: i32,
    pub updated_at: String,
}

/// Resposta de salvamento de ordem/movimento.
#[derive(Debug, Clone, Serialize)]
pub struct MoveReorderQuestResponse {
    pub quest: QuestDto,
}

/// Resposta de criação relâmpago.
#[derive(Debug, Clone, Serialize)]
pub struct QuickCreateQuestResponse {
    pub quest: QuestDto,
}

/// Comando de criação de missão (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateQuestCommand {
    pub campaign_id: String,
    pub title: String,
    pub status: Option<String>,
    pub priority: Option<String>,
    pub difficulty: Option<String>,
    pub description: Option<String>,
    pub faction_or_patron: Option<String>,
    pub icon_name: Option<String>,
}

/// Comando de atualização de missão.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateQuestCommand {
    pub id: String,
    pub title: Option<String>,
    pub status: Option<String>,
    pub priority: Option<String>,
    pub difficulty: Option<String>,
    pub description: Option<String>,
    pub objectives_json: Option<String>,
    pub objectives_completed: Option<i32>,
    pub objectives_total: Option<i32>,
    pub positive_consequences: Option<String>,
    pub negative_consequences: Option<String>,
    pub rewards_json: Option<String>,
    pub faction_or_patron: Option<String>,
    pub icon_name: Option<String>,
    pub sort_order: Option<i32>,
}

/// Comando de movimento e reordenação (drag-and-drop).
#[derive(Debug, Clone, Deserialize)]
pub struct MoveReorderQuestCommand {
    pub id: String,
    pub target_status: String,
    pub new_sort_order: i32,
}

/// Comando de criação relâmpago inline.
#[derive(Debug, Clone, Deserialize)]
pub struct QuickCreateQuestCommand {
    pub campaign_id: String,
    pub title: String,
    pub status: String,
}

/// Comando de exclusão de missão.
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteQuestCommand {
    pub id: String,
}

/// Filtros de listagem de missões.
#[derive(Debug, Clone, Deserialize)]
pub struct ListQuestsFilters {
    pub status: Option<Vec<String>>,
    pub priority: Option<Vec<String>>,
    pub difficulty: Option<Vec<String>>,
    pub query: Option<String>,
    pub include_archived: Option<bool>,
}

/// Converte CreateQuestCommand para CreateQuestInput.
impl From<CreateQuestCommand> for CreateQuestInput {
    fn from(cmd: CreateQuestCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
            title: cmd.title,
            status: cmd.status.as_deref().and_then(parse_status),
            priority: cmd.priority.as_deref().and_then(parse_priority),
            difficulty: cmd.difficulty.as_deref().and_then(parse_difficulty),
            description: cmd.description,
            faction_or_patron: cmd.faction_or_patron,
            icon_name: cmd.icon_name,
        }
    }
}

/// Converte UpdateQuestCommand para UpdateQuestInput.
impl From<UpdateQuestCommand> for UpdateQuestInput {
    fn from(cmd: UpdateQuestCommand) -> Self {
        Self {
            title: cmd.title,
            status: cmd.status.as_deref().and_then(parse_status),
            priority: cmd.priority.as_deref().and_then(parse_priority),
            difficulty: cmd.difficulty.as_deref().and_then(parse_difficulty),
            description: cmd.description,
            objectives_json: cmd.objectives_json,
            objectives_completed: cmd.objectives_completed,
            objectives_total: cmd.objectives_total,
            positive_consequences: cmd.positive_consequences,
            negative_consequences: cmd.negative_consequences,
            rewards_json: cmd.rewards_json,
            faction_or_patron: cmd.faction_or_patron,
            icon_name: cmd.icon_name,
            sort_order: cmd.sort_order,
        }
    }
}

/// Converte MoveReorderQuestCommand para MoveReorderQuestInput.
impl From<MoveReorderQuestCommand> for MoveReorderQuestInput {
    fn from(cmd: MoveReorderQuestCommand) -> Self {
        Self {
            id: cmd.id,
            target_status: parse_status(&cmd.target_status)
                .unwrap_or(crate::domain::quest::QuestStatus::Backlog),
            new_sort_order: cmd.new_sort_order,
        }
    }
}

/// Converte QuickCreateQuestCommand para QuickCreateQuestInput.
impl From<QuickCreateQuestCommand> for QuickCreateQuestInput {
    fn from(cmd: QuickCreateQuestCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
            title: cmd.title,
            status: parse_status(&cmd.status)
                .unwrap_or(crate::domain::quest::QuestStatus::Backlog),
        }
    }
}

/// Converte Quest para QuestSummaryDto.
impl From<Quest> for QuestSummaryDto {
    fn from(q: Quest) -> Self {
        Self {
            id: q.id,
            campaign_id: q.campaign_id,
            title: q.title,
            status: q.status.as_str().to_string(),
            priority: q.priority.as_str().to_string(),
            difficulty: q.difficulty.as_str().to_string(),
            objectives_completed: q.objectives_completed,
            objectives_total: q.objectives_total,
            faction_or_patron: q.faction_or_patron,
            icon_name: q.icon_name,
            sort_order: q.sort_order,
            updated_at: q.updated_at,
        }
    }
}

/// Converte QuestSummary (resumo do repositorio) para QuestSummaryDto.
impl From<crate::domain::quest::QuestSummary> for QuestSummaryDto {
    fn from(q: crate::domain::quest::QuestSummary) -> Self {
        Self {
            id: q.id,
            campaign_id: q.campaign_id,
            title: q.title,
            status: q.status.as_str().to_string(),
            priority: q.priority.as_str().to_string(),
            difficulty: q.difficulty.as_str().to_string(),
            objectives_completed: q.objectives_completed,
            objectives_total: q.objectives_total,
            faction_or_patron: q.faction_or_patron,
            icon_name: q.icon_name,
            sort_order: q.sort_order,
            updated_at: q.updated_at,
        }
    }
}

/// Converte Quest para QuestDto.
impl From<Quest> for QuestDto {
    fn from(q: Quest) -> Self {
        Self {
            id: q.id,
            campaign_id: q.campaign_id,
            title: q.title,
            status: q.status,
            priority: q.priority,
            difficulty: q.difficulty,
            description: q.description,
            objectives_json: q.objectives_json,
            objectives_completed: q.objectives_completed,
            objectives_total: q.objectives_total,
            positive_consequences: q.positive_consequences,
            negative_consequences: q.negative_consequences,
            rewards_json: q.rewards_json,
            faction_or_patron: q.faction_or_patron,
            icon_name: q.icon_name,
            sort_order: q.sort_order,
            archived_at: q.archived_at,
            created_at: q.created_at,
            updated_at: q.updated_at,
        }
    }
}

/// Resposta de obtenção de detalhes de missão.
#[derive(Debug, Clone, Serialize)]
pub struct QuestDetailResponse {
    pub quest: QuestDetailDto,
}

/// Resposta de atualização de detalhes.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateQuestDetailsResponse {
    pub quest: QuestDetailDto,
}

/// Resposta de resolução de desfecho.
#[derive(Debug, Clone, Serialize)]
pub struct ResolveQuestOutcomeResponse {
    pub quest: QuestDetailDto,
}

/// Comando de atualização granular de detalhes (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateQuestDetailsCommand {
    pub id: String,
    pub title: Option<String>,
    pub status: Option<String>,
    pub priority: Option<String>,
    pub difficulty: Option<String>,
    pub description: Option<String>,
    pub objectives_json: Option<String>,
    pub objectives_completed: Option<i32>,
    pub objectives_total: Option<i32>,
    pub positive_consequences: Option<String>,
    pub negative_consequences: Option<String>,
    pub rewards_json: Option<String>,
    pub faction_or_patron: Option<String>,
    pub icon_name: Option<String>,
    pub linked_entities_json: Option<String>,
}

/// Comando de resolução de desfecho (encerramento de missão).
#[derive(Debug, Clone, Deserialize)]
pub struct ResolveQuestOutcomeCommand {
    pub id: String,
    pub resolution_status: String,
    pub outcome_notes: Option<String>,
    pub applied_consequences_summary: Option<String>,
    pub session_timestamp: Option<String>,
}

/// Histórico de desfecho para resposta.
#[derive(Debug, Clone, Serialize)]
pub struct QuestOutcomeHistoryDto {
    pub id: String,
    pub quest_id: String,
    pub campaign_id: String,
    pub resolution_status: String,
    pub outcome_notes: Option<String>,
    pub applied_consequences_summary: Option<String>,
    pub session_timestamp: String,
    pub created_at: String,
}

/// Entidade vinculada para resposta.
#[derive(Debug, Clone, Serialize)]
pub struct QuestLinkedEntityDto {
    pub entity_type: String,
    pub entity_id: String,
    pub name: String,
}

/// Converte UpdateQuestDetailsCommand para UpdateQuestDetailsInput.
impl From<UpdateQuestDetailsCommand> for UpdateQuestDetailsInput {
    fn from(cmd: UpdateQuestDetailsCommand) -> Self {
        Self {
            title: cmd.title,
            status: cmd.status.as_deref().and_then(parse_status),
            priority: cmd.priority.as_deref().and_then(parse_priority),
            difficulty: cmd.difficulty.as_deref().and_then(parse_difficulty),
            description: cmd.description,
            objectives_json: cmd.objectives_json,
            objectives_completed: cmd.objectives_completed,
            objectives_total: cmd.objectives_total,
            positive_consequences: cmd.positive_consequences,
            negative_consequences: cmd.negative_consequences,
            rewards_json: cmd.rewards_json,
            faction_or_patron: cmd.faction_or_patron,
            icon_name: cmd.icon_name,
            linked_entities_json: cmd.linked_entities_json,
        }
    }
}

/// Converte ResolveQuestOutcomeCommand para ResolveQuestOutcomeInput.
impl From<ResolveQuestOutcomeCommand> for ResolveQuestOutcomeInput {
    fn from(cmd: ResolveQuestOutcomeCommand) -> Self {
        Self {
            id: cmd.id,
            resolution_status: parse_status(&cmd.resolution_status)
                .unwrap_or(crate::domain::quest::QuestStatus::Backlog),
            outcome_notes: cmd.outcome_notes,
            applied_consequences_summary: cmd.applied_consequences_summary,
            session_timestamp: cmd.session_timestamp,
        }
    }
}

fn parse_status(s: &str) -> Option<crate::domain::quest::QuestStatus> {
    crate::domain::quest::QuestStatus::from_str(s)
}

fn parse_priority(s: &str) -> Option<crate::domain::quest::QuestPriority> {
    crate::domain::quest::QuestPriority::from_str(s)
}

fn parse_difficulty(s: &str) -> Option<crate::domain::quest::QuestDifficulty> {
    crate::domain::quest::QuestDifficulty::from_str(s)
}

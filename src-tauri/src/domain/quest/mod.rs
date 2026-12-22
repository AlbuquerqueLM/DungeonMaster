// ============================================================================
// DungeonMaster — Domínio de Missões (Quests) (Passo 13/50)
// Entidades puras, Value Objects e trait de repositório (agnóstico de framework).
// ============================================================================

use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

pub mod repository;

/// Status do ciclo de vida de uma missão.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum QuestStatus {
    Backlog,
    Active,
    InProgress,
    Completed,
    Failed,
    Archived,
}

impl QuestStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            QuestStatus::Backlog => "BACKLOG",
            QuestStatus::Active => "ACTIVE",
            QuestStatus::InProgress => "IN_PROGRESS",
            QuestStatus::Completed => "COMPLETED",
            QuestStatus::Failed => "FAILED",
            QuestStatus::Archived => "ARCHIVED",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "BACKLOG" => Some(QuestStatus::Backlog),
            "ACTIVE" => Some(QuestStatus::Active),
            "IN_PROGRESS" => Some(QuestStatus::InProgress),
            "COMPLETED" => Some(QuestStatus::Completed),
            "FAILED" => Some(QuestStatus::Failed),
            "ARCHIVED" => Some(QuestStatus::Archived),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            QuestStatus::Backlog => "Rumores & Ganchos",
            QuestStatus::Active => "Disponíveis / Aceitas",
            QuestStatus::InProgress => "Em Andamento",
            QuestStatus::Completed => "Concluídas",
            QuestStatus::Failed => "Falhas",
            QuestStatus::Archived => "Arquivadas",
        }
    }

    pub fn all() -> Vec<Self> {
        vec![
            QuestStatus::Backlog,
            QuestStatus::Active,
            QuestStatus::InProgress,
            QuestStatus::Completed,
            QuestStatus::Failed,
            QuestStatus::Archived,
        ]
    }
}

/// Nível de prioridade da missão.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum QuestPriority {
    Low,
    Medium,
    High,
    Urgent,
}

impl QuestPriority {
    pub fn as_str(self) -> &'static str {
        match self {
            QuestPriority::Low => "LOW",
            QuestPriority::Medium => "MEDIUM",
            QuestPriority::High => "HIGH",
            QuestPriority::Urgent => "URGENT",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "LOW" => Some(QuestPriority::Low),
            "MEDIUM" => Some(QuestPriority::Medium),
            "HIGH" => Some(QuestPriority::High),
            "URGENT" => Some(QuestPriority::Urgent),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            QuestPriority::Low => "Baixa",
            QuestPriority::Medium => "Média",
            QuestPriority::High => "Alta",
            QuestPriority::Urgent => "Crítica / Urgente",
        }
    }

    pub fn all() -> Vec<Self> {
        vec![
            QuestPriority::Low,
            QuestPriority::Medium,
            QuestPriority::High,
            QuestPriority::Urgent,
        ]
    }

    /// Valor inteiro armazenado no banco (0..=3).
    pub fn as_i32(self) -> i32 {
        match self {
            QuestPriority::Low => 0,
            QuestPriority::Medium => 1,
            QuestPriority::High => 2,
            QuestPriority::Urgent => 3,
        }
    }

    pub fn from_i32(v: i32) -> Option<Self> {
        match v {
            0 => Some(QuestPriority::Low),
            1 => Some(QuestPriority::Medium),
            2 => Some(QuestPriority::High),
            3 => Some(QuestPriority::Urgent),
            _ => None,
        }
    }
}

/// Nível de dificuldade da missão.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum QuestDifficulty {
    Trivial,
    Easy,
    Moderate,
    Hard,
    Deadly,
}

impl QuestDifficulty {
    pub fn as_str(self) -> &'static str {
        match self {
            QuestDifficulty::Trivial => "TRIVIAL",
            QuestDifficulty::Easy => "EASY",
            QuestDifficulty::Moderate => "MODERATE",
            QuestDifficulty::Hard => "HARD",
            QuestDifficulty::Deadly => "DEADLY",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "TRIVIAL" => Some(QuestDifficulty::Trivial),
            "EASY" => Some(QuestDifficulty::Easy),
            "MODERATE" => Some(QuestDifficulty::Moderate),
            "HARD" => Some(QuestDifficulty::Hard),
            "DEADLY" => Some(QuestDifficulty::Deadly),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            QuestDifficulty::Trivial => "Trivial",
            QuestDifficulty::Easy => "Fácil",
            QuestDifficulty::Moderate => "Moderada",
            QuestDifficulty::Hard => "Difícil",
            QuestDifficulty::Deadly => "Mortal",
        }
    }

    pub fn all() -> Vec<Self> {
        vec![
            QuestDifficulty::Trivial,
            QuestDifficulty::Easy,
            QuestDifficulty::Moderate,
            QuestDifficulty::Hard,
            QuestDifficulty::Deadly,
        ]
    }

    /// Valor inteiro armazenado no banco (0..=4).
    pub fn as_i32(self) -> i32 {
        match self {
            QuestDifficulty::Trivial => 0,
            QuestDifficulty::Easy => 1,
            QuestDifficulty::Moderate => 2,
            QuestDifficulty::Hard => 3,
            QuestDifficulty::Deadly => 4,
        }
    }

    pub fn from_i32(v: i32) -> Option<Self> {
        match v {
            0 => Some(QuestDifficulty::Trivial),
            1 => Some(QuestDifficulty::Easy),
            2 => Some(QuestDifficulty::Moderate),
            3 => Some(QuestDifficulty::Hard),
            4 => Some(QuestDifficulty::Deadly),
            _ => None,
        }
    }
}

/// Entidade pura de domínio: uma missão (quest) da campanha.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Quest {
    pub id: String,
    pub campaign_id: String,
    pub title: String,
    pub status: QuestStatus,
    pub priority: QuestPriority,
    pub difficulty: QuestDifficulty,
    pub description: Option<String>,
    pub objectives_json: String, // JSON array de objetivos
    pub objectives_completed: i32,
    pub objectives_total: i32,
    pub positive_consequences: Option<String>,
    pub negative_consequences: Option<String>,
    pub rewards_json: String, // JSON de recompensas
    pub faction_or_patron: Option<String>,
    pub icon_name: Option<String>,
    pub sort_order: i32,
    pub archived_at: Option<String>,
    pub outcome_notes: Option<String>,
    pub outcome_resolved_at: Option<String>,
    pub resolution_status: Option<String>,
    pub linked_entities_json: String,
    pub created_at: String,
    pub updated_at: String,
}

/// Resumo de missão para listagem no Kanban.
#[derive(Debug, Clone, Serialize)]
pub struct QuestSummary {
    pub id: String,
    pub campaign_id: String,
    pub title: String,
    pub status: QuestStatus,
    pub priority: QuestPriority,
    pub difficulty: QuestDifficulty,
    pub objectives_completed: i32,
    pub objectives_total: i32,
    pub faction_or_patron: Option<String>,
    pub icon_name: Option<String>,
    pub sort_order: i32,
    pub updated_at: String,
}

/// DTO de entrada para criação de missão.
#[derive(Debug, Clone, Deserialize)]
pub struct CreateQuestInput {
    pub campaign_id: String,
    pub title: String,
    pub status: Option<QuestStatus>,
    pub priority: Option<QuestPriority>,
    pub difficulty: Option<QuestDifficulty>,
    pub description: Option<String>,
    pub faction_or_patron: Option<String>,
    pub icon_name: Option<String>,
}

/// DTO de entrada para atualização de missão.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateQuestInput {
    pub title: Option<String>,
    pub status: Option<QuestStatus>,
    pub priority: Option<QuestPriority>,
    pub difficulty: Option<QuestDifficulty>,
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

/// Comando de movimentação e reordenação (drag-and-drop entre colunas).
#[derive(Debug, Clone, Deserialize)]
pub struct MoveReorderQuestInput {
    pub id: String,
    pub target_status: QuestStatus,
    pub new_sort_order: i32,
}

/// Comando de criação relâmpago inline (rodape da coluna do Kanban).
#[derive(Debug, Clone, Deserialize)]
pub struct QuickCreateQuestInput {
    pub campaign_id: String,
    pub title: String,
    pub status: QuestStatus,
}

/// DTO de saída para missão.
#[derive(Debug, Clone, Serialize)]
pub struct QuestDto {
    pub id: String,
    pub campaign_id: String,
    pub title: String,
    pub status: QuestStatus,
    pub priority: QuestPriority,
    pub difficulty: QuestDifficulty,
    pub description: Option<String>,
    pub objectives_json: String,
    pub objectives_completed: i32,
    pub objectives_total: i32,
    pub positive_consequences: Option<String>,
    pub negative_consequences: Option<String>,
    pub rewards_json: String,
    pub faction_or_patron: Option<String>,
    pub icon_name: Option<String>,
    pub sort_order: i32,
    pub archived_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Entidade vinculada a uma missão (NPC ou lugar).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuestLinkedEntity {
    pub entity_type: String, // 'npc' | 'location' | 'character'
    pub entity_id: String,
    pub name: String,
}

/// Histórico de desfecho de uma missão (auditoria do que aconteceu na mesa).
#[derive(Debug, Clone, Serialize)]
pub struct QuestOutcomeHistory {
    pub id: String,
    pub quest_id: String,
    pub campaign_id: String,
    pub resolution_status: String,
    pub outcome_notes: Option<String>,
    pub applied_consequences_summary: Option<String>,
    pub session_timestamp: String,
    pub created_at: String,
}

/// DTO de missão detalhada (hidratada com entidades vinculadas e histórico).
#[derive(Debug, Clone, Serialize)]
pub struct QuestDetailDto {
    pub id: String,
    pub campaign_id: String,
    pub title: String,
    pub status: QuestStatus,
    pub priority: QuestPriority,
    pub difficulty: QuestDifficulty,
    pub description: Option<String>,
    pub objectives_json: String,
    pub objectives_completed: i32,
    pub objectives_total: i32,
    pub positive_consequences: Option<String>,
    pub negative_consequences: Option<String>,
    pub rewards_json: String,
    pub faction_or_patron: Option<String>,
    pub icon_name: Option<String>,
    pub sort_order: i32,
    pub archived_at: Option<String>,
    pub outcome_notes: Option<String>,
    pub outcome_resolved_at: Option<String>,
    pub resolution_status: Option<String>,
    pub linked_entities_json: String,
    pub linked_entities: Vec<QuestLinkedEntity>,
    pub outcome_history: Vec<QuestOutcomeHistory>,
    pub created_at: String,
    pub updated_at: String,
}

/// Comando de atualização granular de detalhes da missão.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateQuestDetailsInput {
    pub title: Option<String>,
    pub status: Option<QuestStatus>,
    pub priority: Option<QuestPriority>,
    pub difficulty: Option<QuestDifficulty>,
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
pub struct ResolveQuestOutcomeInput {
    pub id: String,
    pub resolution_status: QuestStatus, // COMPLETED | FAILED | ARCHIVED
    pub outcome_notes: Option<String>,
    pub applied_consequences_summary: Option<String>,
    pub session_timestamp: Option<String>,
}

/// Erro específico de domínio de missão.
#[derive(Debug, Clone, serde::Serialize)]
#[allow(dead_code)]
pub struct QuestError {
    pub code: String,
    pub message: String,
}

impl QuestError {
    pub fn not_found(id: &str) -> Self {
        Self {
            code: "QUEST_NOT_FOUND".to_string(),
            message: format!("Missão não encontrada: {id}"),
        }
    }

    pub fn validation(message: String) -> Self {
        Self {
            code: "QUEST_VALIDATION".to_string(),
            message,
        }
    }
}

/// Módulo de domínio `quest` (marcador DDD).
pub struct QuestModule;

impl DomainModule for QuestModule {
    fn name(&self) -> &'static str {
        "quest"
    }
}

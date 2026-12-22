use crate::domain::campaign::{
    Campaign, CampaignSummary, CreateCampaignInput, UpdateCampaignInput,
};
#[allow(unused_imports)]
use crate::infrastructure::database::DatabasePool;
use serde::Serialize;

/// Trait de repositório de campanha (agnóstico de framework).
///
/// Implementado na camada infrastructure com SQLx.
#[async_trait::async_trait]
pub trait CampaignRepository: Send + Sync {
    /// Cria uma nova campanha e retorna a entidade criada.
    async fn create(&self, input: CreateCampaignInput) -> Result<Campaign, crate::error::AppError>;

    /// Busca uma campanha pelo ID.
    async fn find_by_id(&self, id: &str) -> Result<Option<Campaign>, crate::error::AppError>;

    /// Lista todas as campanhas ordenadas por updated_at DESC.
    async fn list_all(&self) -> Result<Vec<CampaignSummary>, crate::error::AppError>;

    /// Atualiza uma campanha existente.
    async fn update(&self, id: &str, input: UpdateCampaignInput) -> Result<Campaign, crate::error::AppError>;

    /// Exclui uma campanha e todas as entidades vinculadas (cascade).
    async fn delete(&self, id: &str) -> Result<(), crate::error::AppError>;

    /// Atualiza o timestamp de último acesso da campanha.
    async fn touch_access(&self, id: &str) -> Result<(), crate::error::AppError>;

    /// Contagem de fichas (character_sheets) da campanha.
    async fn count_sheets(&self, campaign_id: &str) -> Result<i64, crate::error::AppError>;

    /// Contagem de NPCs (is_npc = true) da campanha.
    async fn count_npcs(&self, campaign_id: &str) -> Result<i64, crate::error::AppError>;

    /// Contagem de lugares da campanha.
    async fn count_locations(&self, campaign_id: &str) -> Result<i64, crate::error::AppError>;

    /// Contagem de missões ATIVAS da campanha.
    async fn count_quests_active(&self, campaign_id: &str) -> Result<i64, crate::error::AppError>;

    /// Contagem de missões COMPLETADAS da campanha.
    async fn count_quests_completed(&self, campaign_id: &str) -> Result<i64, crate::error::AppError>;

    /// Contagem de mapas da campanha.
    async fn count_maps(&self, campaign_id: &str) -> Result<i64, crate::error::AppError>;

    /// Contagem de grids da campanha.
    async fn count_grids(&self, campaign_id: &str) -> Result<i64, crate::error::AppError>;

    /// Contagem de batalhas da campanha.
    async fn count_battles(&self, campaign_id: &str) -> Result<i64, crate::error::AppError>;

    /// Lista missões ativas (top N ordenadas por prioridade).
    async fn list_active_quests(&self, campaign_id: &str) -> Result<Vec<QuestSummary>, crate::error::AppError>;

    /// Lista atividade recente unificada (fichas, NPCs, lugares, missões, narrações).
    async fn list_recent_activity(&self, campaign_id: &str) -> Result<Vec<RecentActivityDto>, crate::error::AppError>;

    /// Busca batalha ativa (status = 'ACTIVE').
    async fn get_active_battle(&self, campaign_id: &str) -> Result<Option<ActiveBattleDto>, crate::error::AppError>;

    /// Busca mapa atual da party (mapa vinculado à batalha ativa ou mapa principal).
    async fn get_current_map(&self, campaign_id: &str) -> Result<Option<MapSummaryDto>, crate::error::AppError>;

    /// Atualiza o settings_json de uma campanha.
    async fn update_settings_json(&self, id: &str, settings_json: &str) -> Result<(), crate::error::AppError>;
}

/// DTO resumido de missão para o dashboard.
#[derive(Debug, Clone, Serialize)]
pub struct QuestSummary {
    pub id: String,
    pub title: String,
    pub status: String,
    pub priority: i32,
}

/// DTO resumido de atividade recente (unificada).
#[derive(Debug, Clone, Serialize)]
pub struct RecentActivityDto {
    pub id: String,
    pub name: String,
    pub entity_type: String,
    pub updated_at: String,
}

/// DTO de batalha ativa.
#[derive(Debug, Clone, Serialize)]
pub struct ActiveBattleDto {
    pub id: String,
    pub name: String,
    pub current_round: i32,
    pub combatants_count: i32,
}

/// DTO de mapa atual da party.
#[derive(Debug, Clone, Serialize)]
pub struct MapSummaryDto {
    pub id: String,
    pub name: String,
    pub map_type: String,
    pub image_path: Option<String>,
}

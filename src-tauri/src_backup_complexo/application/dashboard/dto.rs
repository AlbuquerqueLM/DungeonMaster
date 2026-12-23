use serde::{Deserialize, Serialize};

/// Resposta do dashboard com telemetria consolidada da campanha.
#[derive(Debug, Clone, Serialize)]
pub struct DashboardSummaryDto {
    pub campaign: CampaignDashboardDto,
    pub recent_recent: Vec<RecentActivityDto>,
    pub active_quests: Vec<ActiveQuestDto>,
    pub active_battle: Option<ActiveBattleDto>,
    pub current_map: Option<CurrentMapDto>,
}

/// Resumo da campanha ativa para o dashboard.
#[derive(Debug, Clone, Serialize)]
pub struct CampaignDashboardDto {
    pub id: String,
    pub name: String,
    pub narrator: String,
    pub system_type: String,
    pub cover_image_path: Option<String>,
    pub sheets_count: i64,
    pub npcs_count: i64,
    pub locations_count: i64,
    pub quests_active_count: i64,
    pub quests_completed_count: i64,
    pub maps_count: i64,
    pub grids_count: i64,
    pub battles_count: i64,
}

/// Atividade recente unificada (fichas, NPCs, lugares, missões, narrações).
#[derive(Debug, Clone, Serialize)]
pub struct RecentActivityDto {
    pub id: String,
    pub name: String,
    pub entity_type: String, // "character", "npc", "location", "quest", "narration"
    pub updated_at: String,
}

/// Missão ativa para o dashboard.
#[derive(Debug, Clone, Serialize)]
pub struct ActiveQuestDto {
    pub id: String,
    pub title: String,
    pub status: String,
    pub priority: i32,
}

/// Batalha ativa no dashboard.
#[derive(Debug, Clone, Serialize)]
pub struct ActiveBattleDto {
    pub id: String,
    pub name: String,
    pub current_round: i32,
    pub combatants_count: i32,
}

/// Mapa atual da party no dashboard.
#[derive(Debug, Clone, Serialize)]
pub struct CurrentMapDto {
    pub id: String,
    pub name: String,
    pub map_type: String,
    pub image_path: Option<String>,
}

/// Comando de scratchpad (anotações do mestre).
#[derive(Debug, Clone, Deserialize)]
pub struct SaveScratchpadCommand {
    pub campaign_id: String,
    pub content_markdown: String,
}

/// Comando de checklist de sessão.
#[derive(Debug, Clone, Deserialize)]
pub struct SaveSessionChecklistCommand {
    pub campaign_id: String,
    pub checklist_json: String,
}

/// Resposta de scratchpad salvo.
#[derive(Debug, Clone, Serialize)]
pub struct SaveScratchpadResponse {
    pub campaign_id: String,
    pub saved_at: String,
}

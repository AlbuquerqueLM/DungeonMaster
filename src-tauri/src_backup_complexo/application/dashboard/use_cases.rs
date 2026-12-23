use crate::application::dashboard::dto::*;
use crate::domain::campaign::repository::CampaignRepository;
use crate::error::AppError;
use chrono::Utc;

/// Caso de uso: obter dashboard com telemetria da campanha.
pub struct GetDashboardUseCase<R: CampaignRepository> {
    repo: R,
}

impl<R: CampaignRepository> GetDashboardUseCase<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub async fn execute(&self, campaign_id: &str) -> Result<DashboardSummaryDto, AppError> {
        let campaign = self
            .repo
            .find_by_id(campaign_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("campanha não encontrada: {campaign_id}")))?;

        let sheets_count = self.repo.count_sheets(campaign_id).await?;
        let npcs_count = self.repo.count_npcs(campaign_id).await?;
        let locations_count = self.repo.count_locations(campaign_id).await?;
        let quests_active_count = self.repo.count_quests_active(campaign_id).await?;
        let quests_completed_count = self.repo.count_quests_completed(campaign_id).await?;
        let maps_count = self.repo.count_maps(campaign_id).await?;
        let grids_count = self.repo.count_grids(campaign_id).await?;
        let battles_count = self.repo.count_battles(campaign_id).await?;

        let recent_activity: Vec<RecentActivityDto> = self
            .repo
            .list_recent_activity(campaign_id)
            .await?
            .into_iter()
            .map(|a| RecentActivityDto {
                id: a.id,
                name: a.name,
                entity_type: a.entity_type,
                updated_at: a.updated_at,
            })
            .collect();

        let active_quests: Vec<ActiveQuestDto> = self
            .repo
            .list_active_quests(campaign_id)
            .await?
            .into_iter()
            .map(|q| ActiveQuestDto {
                id: q.id,
                title: q.title,
                status: q.status,
                priority: q.priority,
            })
            .collect();

        let active_battle: Option<ActiveBattleDto> = self
            .repo
            .get_active_battle(campaign_id)
            .await?
            .map(|b| ActiveBattleDto {
                id: b.id,
                name: b.name,
                current_round: b.current_round,
                combatants_count: b.combatants_count,
            });

        let current_map: Option<CurrentMapDto> = self
            .repo
            .get_current_map(campaign_id)
            .await?
            .map(|m| CurrentMapDto {
                id: m.id,
                name: m.name,
                map_type: m.map_type,
                image_path: m.image_path,
            });

        Ok(DashboardSummaryDto {
            campaign: CampaignDashboardDto {
                id: campaign.id,
                name: campaign.name,
                narrator: campaign.narrator,
                system_type: campaign.system_type,
                cover_image_path: campaign.cover_image_path,
                sheets_count,
                npcs_count,
                locations_count,
                quests_active_count,
                quests_completed_count,
                maps_count,
                grids_count,
                battles_count,
            },
            recent_recent: recent_activity,
            active_quests,
            active_battle,
            current_map,
        })
    }
}

/// Caso de uso: salvar scratchpad (anotações do mestre).
pub struct SaveScratchpadUseCase;

impl SaveScratchpadUseCase {
    pub fn new() -> Self {
        Self
    }

    pub async fn execute(
        &self,
        input: SaveScratchpadCommand,
    ) -> Result<SaveScratchpadResponse, AppError> {
        let saved_at = Utc::now().to_rfc3339();

        Ok(SaveScratchpadResponse {
            campaign_id: input.campaign_id,
            saved_at,
        })
    }
}

/// Caso de uso: salvar checklist de sessão.
pub struct SaveSessionChecklistUseCase;

impl SaveSessionChecklistUseCase {
    pub fn new() -> Self {
        Self
    }

    pub async fn execute(
        &self,
        input: SaveSessionChecklistCommand,
    ) -> Result<SaveScratchpadResponse, AppError> {
        let saved_at = Utc::now().to_rfc3339();

        Ok(SaveScratchpadResponse {
            campaign_id: input.campaign_id,
            saved_at,
        })
    }
}

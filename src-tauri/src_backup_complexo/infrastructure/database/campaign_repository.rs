use crate::domain::campaign::{
    Campaign, CampaignSummary, CreateCampaignInput, UpdateCampaignInput,
};
use crate::domain::campaign::repository::{
    ActiveBattleDto, CampaignRepository, MapSummaryDto, QuestSummary,
    RecentActivityDto,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use sqlx::Row;

#[derive(Debug, Clone)]
pub struct SqliteCampaignRepository {
    pool: DatabasePool,
}

impl SqliteCampaignRepository {
    pub fn new(pool: DatabasePool) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl CampaignRepository for SqliteCampaignRepository {
    async fn create(&self, input: CreateCampaignInput) -> Result<Campaign, AppError> {
        let id = uuid::Uuid::now_v7().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        // Valida system_type
        let valid_types = ["ADD_2E", "HUNTERS_HUNTED", "AVATAR_LEGENDS"];
        if !valid_types.contains(&input.system_type.as_str()) {
            return Err(AppError::Infrastructure(format!(
                "sistema de regras inválido: {}", input.system_type
            )));
        }

        sqlx::query(
            r#"INSERT INTO campaigns (id, name, narrator, system_type, cover_image_path, active_battle_id, settings_json, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)"#,
        )
        .bind(&id)
        .bind(&input.name)
        .bind(&input.narrator)
        .bind(&input.system_type)
        .bind(&input.cover_image_path)
        .bind::<Option<String>>(None)
        .bind("{}")
        .bind(&now)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(Campaign {
            id,
            name: input.name,
            narrator: input.narrator,
            system_type: input.system_type,
            cover_image_path: input.cover_image_path,
            active_battle_id: None,
            settings_json: "{}".to_string(),
            created_at: now.clone(),
            updated_at: now,
        })
    }

    async fn find_by_id(&self, id: &str) -> Result<Option<Campaign>, AppError> {
        let row = sqlx::query(
            "SELECT id, name, narrator, system_type, cover_image_path, active_battle_id, settings_json, created_at, updated_at FROM campaigns WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| Campaign {
            id: r.get("id"),
            name: r.get("name"),
            narrator: r.get("narrator"),
            system_type: r.get("system_type"),
            cover_image_path: r.get("cover_image_path"),
            active_battle_id: r.get("active_battle_id"),
            settings_json: r.get("settings_json"),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        }))
    }

    async fn list_all(&self) -> Result<Vec<CampaignSummary>, AppError> {
        let rows = sqlx::query(
            r#"SELECT c.id, c.name, c.narrator, c.system_type, c.cover_image_path, c.created_at, c.updated_at,
               COUNT(DISTINCT cs.id) as total_sheets,
               COUNT(DISTINCT CASE WHEN cs.is_npc = 1 THEN cs.id END) as total_npcs,
               COUNT(DISTINCT q.id) as total_quests,
               COUNT(DISTINCT l.id) as total_locations
               FROM campaigns c
               LEFT JOIN character_sheets cs ON cs.campaign_id = c.id
               LEFT JOIN quests q ON q.campaign_id = c.id
               LEFT JOIN locations l ON l.campaign_id = c.id
               GROUP BY c.id, c.name, c.narrator, c.system_type, c.cover_image_path, c.created_at, c.updated_at
               ORDER BY c.updated_at DESC"#,
        )
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| CampaignSummary {
                id: r.get("id"),
                name: r.get("name"),
                narrator: r.get("narrator"),
                system_type: r.get("system_type"),
                cover_image_path: r.get("cover_image_path"),
                updated_at: r.get("updated_at"),
                total_sheets: r.get::<Option<i64>, _>("total_sheets").unwrap_or(0),
                total_npcs: r.get::<Option<i64>, _>("total_npcs").unwrap_or(0),
                total_quests: r.get::<Option<i64>, _>("total_quests").unwrap_or(0),
                total_locations: r.get::<Option<i64>, _>("total_locations").unwrap_or(0),
            })
            .collect())
    }

    async fn update(&self, id: &str, input: UpdateCampaignInput) -> Result<Campaign, AppError> {
        // Busca campanha existente
        let _existing = self
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("campanha não encontrada: {id}")))?;

        let now = chrono::Utc::now().to_rfc3339();

        sqlx::query(
            "UPDATE campaigns SET name = COALESCE(?1, name), narrator = COALESCE(?2, narrator), cover_image_path = COALESCE(?3, cover_image_path), settings_json = COALESCE(?4, settings_json), updated_at = ?5 WHERE id = ?6",
        )
        .bind(input.name)
        .bind(input.narrator)
        .bind(input.cover_image_path)
        .bind(input.settings_json)
        .bind(now)
        .bind(id)
        .execute(&self.pool.inner)
        .await?;

        // Retorna campanha atualizada
        self.find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("campanha não encontrada: {id}")))
    }

    async fn delete(&self, id: &str) -> Result<(), AppError> {
        sqlx::query("DELETE FROM campaigns WHERE id = ?1")
            .bind(id)
            .execute(&self.pool.inner)
            .await?;

        Ok(())
    }

    async fn touch_access(&self, id: &str) -> Result<(), AppError> {
        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query("UPDATE campaigns SET updated_at = ?1 WHERE id = ?2")
            .bind(now)
            .bind(id)
            .execute(&self.pool.inner)
            .await?;

        Ok(())
    }

    async fn update_settings_json(&self, id: &str, settings_json: &str) -> Result<(), AppError> {
        sqlx::query("UPDATE campaigns SET settings_json = ?1, updated_at = ?2 WHERE id = ?3")
            .bind(settings_json)
            .bind(chrono::Utc::now().to_rfc3339())
            .bind(id)
            .execute(&self.pool.inner)
            .await?;

        Ok(())
    }

    async fn count_sheets(&self, campaign_id: &str) -> Result<i64, AppError> {
        let row: (Option<i64>,) = sqlx::query_as(
            "SELECT COUNT(*) FROM character_sheets WHERE campaign_id = ?1",
        )
        .bind(campaign_id)
        .fetch_one(&self.pool.inner)
        .await?;
        Ok(row.0.unwrap_or(0))
    }

    async fn count_npcs(&self, campaign_id: &str) -> Result<i64, AppError> {
        let row: (Option<i64>,) = sqlx::query_as(
            "SELECT COUNT(*) FROM character_sheets WHERE campaign_id = ?1 AND is_npc = 1",
        )
        .bind(campaign_id)
        .fetch_one(&self.pool.inner)
        .await?;
        Ok(row.0.unwrap_or(0))
    }

    async fn count_locations(&self, campaign_id: &str) -> Result<i64, AppError> {
        let row: (Option<i64>,) = sqlx::query_as(
            "SELECT COUNT(*) FROM locations WHERE campaign_id = ?1",
        )
        .bind(campaign_id)
        .fetch_one(&self.pool.inner)
        .await?;
        Ok(row.0.unwrap_or(0))
    }

    async fn count_quests_active(&self, campaign_id: &str) -> Result<i64, AppError> {
        let row: (Option<i64>,) = sqlx::query_as(
            "SELECT COUNT(*) FROM quests WHERE campaign_id = ?1 AND status = 'ACTIVE'",
        )
        .bind(campaign_id)
        .fetch_one(&self.pool.inner)
        .await?;
        Ok(row.0.unwrap_or(0))
    }

    async fn count_quests_completed(&self, campaign_id: &str) -> Result<i64, AppError> {
        let row: (Option<i64>,) = sqlx::query_as(
            "SELECT COUNT(*) FROM quests WHERE campaign_id = ?1 AND status = 'COMPLETED'",
        )
        .bind(campaign_id)
        .fetch_one(&self.pool.inner)
        .await?;
        Ok(row.0.unwrap_or(0))
    }

    async fn count_maps(&self, campaign_id: &str) -> Result<i64, AppError> {
        let row: (Option<i64>,) = sqlx::query_as(
            "SELECT COUNT(*) FROM maps WHERE campaign_id = ?1",
        )
        .bind(campaign_id)
        .fetch_one(&self.pool.inner)
        .await?;
        Ok(row.0.unwrap_or(0))
    }

    async fn count_grids(&self, campaign_id: &str) -> Result<i64, AppError> {
        let row: (Option<i64>,) = sqlx::query_as(
            "SELECT COUNT(*) FROM maps WHERE campaign_id = ?1 AND map_type = 'TACTICAL_GRID'",
        )
        .bind(campaign_id)
        .fetch_one(&self.pool.inner)
        .await?;
        Ok(row.0.unwrap_or(0))
    }

    async fn count_battles(&self, campaign_id: &str) -> Result<i64, AppError> {
        let row: (Option<i64>,) = sqlx::query_as(
            "SELECT COUNT(*) FROM battles WHERE campaign_id = ?1",
        )
        .bind(campaign_id)
        .fetch_one(&self.pool.inner)
        .await?;
        Ok(row.0.unwrap_or(0))
    }

    async fn list_active_quests(&self, campaign_id: &str) -> Result<Vec<QuestSummary>, AppError> {
        let rows = sqlx::query(
            "SELECT id, title, status, priority FROM quests WHERE campaign_id = ?1 AND status = 'ACTIVE' ORDER BY priority DESC LIMIT 5",
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| QuestSummary {
                id: r.get("id"),
                title: r.get("title"),
                status: r.get("status"),
                priority: r.get::<Option<i64>, _>("priority").unwrap_or(0) as i32,
            })
            .collect())
    }

    async fn list_recent_activity(&self, campaign_id: &str) -> Result<Vec<RecentActivityDto>, AppError> {
        let rows = sqlx::query(
            r#"SELECT id, name, 'character' as entity_type, updated_at FROM character_sheets WHERE campaign_id = ?1
               UNION ALL
               SELECT id, name, 'npc', updated_at FROM character_sheets WHERE campaign_id = ?1 AND is_npc = 1
               UNION ALL
               SELECT id, name, 'location', updated_at FROM locations WHERE campaign_id = ?1
               UNION ALL
               SELECT id, title as name, 'quest', updated_at FROM quests WHERE campaign_id = ?1
               UNION ALL
               SELECT id, title as name, 'narration', updated_at FROM narration_canvases WHERE campaign_id = ?1
               ORDER BY updated_at DESC LIMIT 8"#,
        )
        .bind(campaign_id)
        .bind(campaign_id)
        .bind(campaign_id)
        .bind(campaign_id)
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| RecentActivityDto {
                id: r.get("id"),
                name: r.get("name"),
                entity_type: r.get("entity_type"),
                updated_at: r.get("updated_at"),
            })
            .collect())
    }

    async fn get_active_battle(&self, campaign_id: &str) -> Result<Option<ActiveBattleDto>, AppError> {
        let row = sqlx::query(
            "SELECT id, name, current_round, (SELECT COUNT(*) FROM combatants WHERE battle_id = b.id) as combatants_count FROM battles WHERE campaign_id = ?1 AND status = 'ACTIVE' LIMIT 1",
        )
        .bind(campaign_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| ActiveBattleDto {
            id: r.get("id"),
            name: r.get("name"),
            current_round: r.get("current_round"),
            combatants_count: r.get::<Option<i64>, _>("combatants_count").unwrap_or(0) as i32,
        }))
    }

    async fn get_current_map(&self, campaign_id: &str) -> Result<Option<MapSummaryDto>, AppError> {
        // Primeiro tenta obter o mapa vinculado à batalha ativa
        let row = sqlx::query(
            "SELECT m.id, m.name, m.map_type, m.image_path FROM maps m JOIN battles b ON m.id = b.grid_map_id WHERE b.campaign_id = ?1 AND b.status = 'ACTIVE' LIMIT 1",
        )
        .bind(campaign_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        if let Some(r) = row {
            return Ok(Some(MapSummaryDto {
                id: r.get("id"),
                name: r.get("name"),
                map_type: r.get("map_type"),
                image_path: r.get("image_path"),
            }));
        }

        // Caso contrário, retorna o primeiro mapa da campanha
        let row = sqlx::query(
            "SELECT id, name, map_type, image_path FROM maps WHERE campaign_id = ?1 LIMIT 1",
        )
        .bind(campaign_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| MapSummaryDto {
            id: r.get("id"),
            name: r.get("name"),
            map_type: r.get("map_type"),
            image_path: r.get("image_path"),
        }))
    }
}

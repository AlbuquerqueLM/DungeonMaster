use crate::domain::campaign::repository::CampaignRepository;
use crate::domain::campaign::{
    Campaign, CampaignSummary, CreateCampaignInput, UpdateCampaignInput,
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
        .bind(&now)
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
            .bind(&now)
            .bind(id)
            .execute(&self.pool.inner)
            .await?;

        Ok(())
    }
}

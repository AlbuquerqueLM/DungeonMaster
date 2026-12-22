// ============================================================================
// DungeonMaster - Repositorio SQLite de Fichas (Passo 15/50)
// Implementacao SQLx do CharacterSheetRepository com anexacao atomica de XP
// e upload de retrato/token via ImageProcessorService.
// ============================================================================

use crate::domain::character_sheet::repository::{
    CharacterSheetRepository, EvolutionLogAppendResult, EvolutionLogEntry,
    PortraitUploadResult, TokenUploadResult,
};
use crate::domain::character_sheet::{
    AppendEvolutionLogInput, CharacterSheet, CharacterSheetSummary,
    CreateCharacterSheetInput, UpdateCharacterSheetInput, UploadSheetPortraitInput,
    UploadSheetTokenInput,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use crate::infrastructure::media::processor::ImageProcessorService;
use chrono::Utc;
use sqlx::Row;

#[derive(Debug, Clone)]
pub struct SqliteCharacterSheetRepository {
    pool: DatabasePool,
    media_processor: ImageProcessorService,
}

impl SqliteCharacterSheetRepository {
    pub fn new(pool: DatabasePool, media_processor: ImageProcessorService) -> Self {
        Self {
            pool,
            media_processor,
        }
    }
}

#[async_trait::async_trait]
impl CharacterSheetRepository for SqliteCharacterSheetRepository
{
    async fn create(
        &self,
        input: CreateCharacterSheetInput,
    ) -> Result<CharacterSheet, AppError> {
        if input.name.trim().is_empty() {
            return Err(AppError::Domain("O nome da ficha nao pode ser vazio.".to_string()));
        }

        let id = uuid::Uuid::now_v7().to_string();
        let now = Utc::now().to_rfc3339();
        let system_data_json = "{}".to_string();
        let xp_log_json = "[]".to_string();

        sqlx::query(
            r#"INSERT INTO character_sheets (
                id, campaign_id, name, player_name, is_npc, portrait_path,
                token_path, system_data_json, xp_log_json, gm_secret_notes,
                created_at, updated_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)"#,
        )
        .bind(&id)
        .bind(&input.campaign_id)
        .bind(&input.name)
        .bind(&input.player_name)
        .bind(input.is_npc)
        .bind::<Option<String>>(None)
        .bind::<Option<String>>(None)
        .bind(&system_data_json)
        .bind(&xp_log_json)
        .bind::<Option<String>>(None)
        .bind(&now)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(CharacterSheet {
            id,
            campaign_id: input.campaign_id,
            title: input.name,
            player_name: input.player_name,
            is_npc: input.is_npc,
            portrait_path: None,
            token_path: None,
            system_data_json,
            xp_log_json,
            gm_secret_notes: None,
            created_at: now.clone(),
            updated_at: now,
        })
    }

    async fn find_by_id(&self, id: &str) -> Result<Option<CharacterSheet>, AppError> {
        let row = sqlx::query(
            "SELECT id, campaign_id, name, player_name, is_npc, portrait_path, token_path,\n             system_data_json, xp_log_json, gm_secret_notes, created_at, updated_at\n             FROM character_sheets WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| self.row_to_sheet(&r)))
    }

    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<CharacterSheetSummary>, AppError> {
        let rows = sqlx::query(
            r#"SELECT id, campaign_id, name, player_name, is_npc, portrait_path, token_path,\n             system_data_json, xp_log_json, gm_secret_notes, created_at, updated_at\n             FROM character_sheets\n             WHERE campaign_id = ?1\n             ORDER BY updated_at DESC"#,
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| self.row_to_summary(&r))
            .collect())
    }

    async fn list_player_sheets(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<CharacterSheetSummary>, AppError> {
        let rows = sqlx::query(
            r#"SELECT id, campaign_id, name, player_name, is_npc, portrait_path, token_path,\n             system_data_json, xp_log_json, gm_secret_notes, created_at, updated_at\n             FROM character_sheets\n             WHERE campaign_id = ?1 AND is_npc = 0\n             ORDER BY updated_at DESC"#,
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| self.row_to_summary(&r))
            .collect())
    }

    async fn list_all_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<CharacterSheetSummary>, AppError> {
        self.list_by_campaign(campaign_id).await
    }

    async fn update(
        &self,
        id: &str,
        input: UpdateCharacterSheetInput,
    ) -> Result<CharacterSheet, AppError> {
        let _existing = self
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("ficha nao encontrada: {id}")))?;

        let now = Utc::now().to_rfc3339();
        let current = self.find_by_id(id).await?.ok_or_else(|| {
            AppError::NotFound(format!("ficha nao encontrada: {id}"))
        })?;

        let title = input.name.unwrap_or(current.title);
        let player_name = input.player_name.unwrap_or(current.player_name);
        let system_data_json = input.system_data_json.unwrap_or(current.system_data_json);
        let gm_secret_notes = input.gm_secret_notes.or(current.gm_secret_notes);

        sqlx::query(
            r#"UPDATE character_sheets
               SET name = ?2, player_name = ?3, system_data_json = ?4,
                   gm_secret_notes = ?5, updated_at = ?6
               WHERE id = ?1"#,
        )
        .bind(id)
        .bind(&title)
        .bind(&player_name)
        .bind(&system_data_json)
        .bind(gm_secret_notes.as_deref())
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("ficha nao encontrada: {id}")))
    }

    async fn delete(&self, id: &str) -> Result<(), AppError> {
        sqlx::query("DELETE FROM character_sheets WHERE id = ?1")
            .bind(id)
            .execute(&self.pool.inner)
            .await?;

        Ok(())
    }

    async fn append_evolution_log(
        &self,
        input: AppendEvolutionLogInput,
    ) -> Result<EvolutionLogAppendResult, AppError> {
        let _existing = self
            .find_by_id(&input.sheet_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("ficha nao encontrada: {}", input.sheet_id))
            })?;

        let now = Utc::now().to_rfc3339();

        // Carrega o log de XP atual.
        let row = sqlx::query("SELECT xp_log_json FROM character_sheets WHERE id = ?1")
            .bind(&input.sheet_id)
            .fetch_one(&self.pool.inner)
            .await?;
        let xp_log_json: String = row.get("xp_log_json");

        let mut entries: Vec<EvolutionLogEntry> =
            serde_json::from_str(&xp_log_json).unwrap_or_default();

        let entry = EvolutionLogEntry {
            session_name: input.session_name,
            reason: input.reason,
            xp_delta: input.xp_delta,
            new_level: input.new_level,
            recorded_at: now.clone(),
        };
        entries.push(entry.clone());

        let xp_total: i32 = entries.iter().map(|e| e.xp_delta).sum();
        let new_level = input.new_level;

        let new_xp_log_json = serde_json::to_string(&entries).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar log de XP: {e}"))
        })?;

        sqlx::query(
            "UPDATE character_sheets\n               SET xp_log_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.sheet_id)
        .bind(&new_xp_log_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(EvolutionLogAppendResult {
            sheet_id: input.sheet_id,
            xp_total,
            new_level,
        })
    }

    async fn upload_portrait(
        &self,
        input: UploadSheetPortraitInput,
    ) -> Result<PortraitUploadResult, AppError> {
        let _existing = self
            .find_by_id(&input.sheet_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("ficha nao encontrada: {}", input.sheet_id))
            })?;

        let processed = self
            .media_processor
            .ingest_image(
                &input.image_bytes,
                crate::infrastructure::media::processor::MediaCategory::Portraits,
                crate::infrastructure::media::processor::MediaProfile::Portrait,
                input.crop.map(|c| {
                    crate::infrastructure::media::processor::CropRect {
                        x: c.x,
                        y: c.y,
                        width: c.width,
                        height: c.height,
                    }
                }),
            )
            .await?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE character_sheets\n               SET portrait_path = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.sheet_id)
        .bind(&processed.file_path)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(PortraitUploadResult {
            sheet_id: input.sheet_id,
            portrait_path: processed.file_path,
            thumbnail_path: processed.thumbnail_path,
        })
    }

    async fn upload_token(
        &self,
        input: UploadSheetTokenInput,
    ) -> Result<TokenUploadResult, AppError> {
        let _existing = self
            .find_by_id(&input.sheet_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("ficha nao encontrada: {}", input.sheet_id))
            })?;

        let processed = self
            .media_processor
            .ingest_image(
                &input.token_bytes,
                crate::infrastructure::media::processor::MediaCategory::Tokens,
                crate::infrastructure::media::processor::MediaProfile::Token,
                None,
            )
            .await?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE character_sheets\n               SET token_path = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.sheet_id)
        .bind(&processed.file_path)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(TokenUploadResult {
            sheet_id: input.sheet_id,
            token_path: processed.file_path,
            thumbnail_path: processed.thumbnail_path,
        })
    }
}

impl SqliteCharacterSheetRepository {
    fn row_to_sheet(&self, r: &sqlx::sqlite::SqliteRow) -> CharacterSheet {
        CharacterSheet {
            id: r.get::<String, _>("id"),
            campaign_id: r.get::<String, _>("campaign_id"),
            title: r.get::<String, _>("name"),
            player_name: r.get::<String, _>("player_name"),
            is_npc: r.get::<bool, _>("is_npc"),
            portrait_path: r.get::<Option<String>, _>("portrait_path"),
            token_path: r.get::<Option<String>, _>("token_path"),
            system_data_json: r.get::<String, _>("system_data_json"),
            xp_log_json: r.get::<String, _>("xp_log_json"),
            gm_secret_notes: r.get::<Option<String>, _>("gm_secret_notes"),
            created_at: r.get::<String, _>("created_at"),
            updated_at: r.get::<String, _>("updated_at"),
        }
    }

    fn row_to_summary(&self, r: &sqlx::sqlite::SqliteRow) -> CharacterSheetSummary {
        CharacterSheetSummary {
            id: r.get::<String, _>("id"),
            campaign_id: r.get::<String, _>("campaign_id"),
            name: r.get::<String, _>("name"),
            player_name: r.get::<String, _>("player_name"),
            is_npc: r.get::<bool, _>("is_npc"),
            portrait_path: r.get::<Option<String>, _>("portrait_path"),
            token_path: r.get::<Option<String>, _>("token_path"),
            system_type: String::new(),
            xp_total: 0,
            level: 0,
            health_current: 0,
            health_max: 0,
            sort_order: 0,
            updated_at: r.get::<String, _>("updated_at"),
        }
    }
}

// ============================================================================
// DungeonMaster — Repositório SQLite de Ativos de Combate (Passo 24/50)
// Implementação SQLx do CombatAssetRepository para a Biblioteca de Ativos
// de Combate (Tokens, Cenários, Armas, Efeitos).
// ============================================================================

use crate::domain::combat_asset::repository::CombatAssetRepository;
use crate::domain::combat_asset::{
    AssetCategory, CreateCombatAssetInput, CombatAsset, CombatAssetSummary,
    UpdateCombatAssetInput,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use chrono::Utc;
use sqlx::Row;

#[derive(Debug, Clone)]
pub struct SqliteCombatAssetRepository {
    pool: DatabasePool,
}

impl SqliteCombatAssetRepository {
    pub fn new(pool: DatabasePool) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl CombatAssetRepository for SqliteCombatAssetRepository {
    async fn create(&self, input: CreateCombatAssetInput) -> Result<CombatAsset, AppError> {
        if input.name.trim().is_empty() {
            return Err(AppError::Domain(
                "O nome do ativo não pode ser vazio.".to_string(),
            ));
        }

        let id = uuid::Uuid::now_v7().to_string();
        let now = Utc::now().to_rfc3339();
        let category_str = input.category.as_str().to_string();
        let tags_json = input
            .tags_json
            .unwrap_or_else(|| "[]".to_string());
        let width = input.default_width_cells.unwrap_or(1);
        let height = input.default_height_cells.unwrap_or(1);
        let bg_tolerance = input.bg_tolerance.unwrap_or(30);

        sqlx::query(
            r#"INSERT INTO assets_library (
                id, campaign_id, category, name, tags_json, file_path,
                thumbnail_path, default_width_cells, default_height_cells,
                chroma_key_color, bg_tolerance, created_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)"#,
        )
        .bind(&id)
        .bind(&input.campaign_id)
        .bind(&category_str)
        .bind(&input.name)
        .bind(&tags_json)
        .bind(&input.file_path)
        .bind(input.thumbnail_path.as_deref())
        .bind(width)
        .bind(height)
        .bind(input.chroma_key_color.as_deref())
        .bind(bg_tolerance)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(CombatAsset {
            id,
            campaign_id: input.campaign_id,
            category: input.category,
            name: input.name,
            tags_json,
            file_path: input.file_path,
            thumbnail_path: input.thumbnail_path,
            default_width_cells: width,
            default_height_cells: height,
            chroma_key_color: input.chroma_key_color,
            bg_tolerance,
            created_at: now.clone(),
            updated_at: None,
        })
    }

    async fn find_by_id(&self, id: &str) -> Result<Option<CombatAsset>, AppError> {
        let row = sqlx::query(
            "SELECT id, campaign_id, category, name, tags_json, file_path,\n             thumbnail_path, default_width_cells, default_height_cells,\n             chroma_key_color, bg_tolerance, created_at\n             FROM assets_library\n             WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| self.row_to_asset(&r)))
    }

    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<CombatAssetSummary>, AppError> {
        let rows = sqlx::query(
            "SELECT id, campaign_id, category, name, tags_json, file_path,\n             thumbnail_path, default_width_cells, default_height_cells,\n             chroma_key_color, bg_tolerance, created_at\n             FROM assets_library\n             WHERE campaign_id = ?1\n             ORDER BY name ASC",
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        let mut summaries = Vec::new();
        for r in &rows {
            let category: String = r.get::<String, _>("category");
            let chroma_key_color: Option<String> =
                r.try_get::<Option<String>, _>("chroma_key_color").ok().flatten();
            let bg_tolerance: i32 = r.try_get("bg_tolerance").unwrap_or(30);

            summaries.push(CombatAssetSummary {
                id: r.get::<String, _>("id"),
                campaign_id: r.get::<String, _>("campaign_id"),
                category: AssetCategory::from_str(&category)
                    .unwrap_or(AssetCategory::Token),
                name: r.get::<String, _>("name"),
                tags_json: r.get::<String, _>("tags_json"),
                file_path: r.get::<String, _>("file_path"),
                thumbnail_path: r
                    .try_get::<Option<String>, _>("thumbnail_path")
                    .ok()
                    .flatten(),
                default_width_cells: r.get::<i32, _>("default_width_cells"),
                default_height_cells: r.get::<i32, _>("default_height_cells"),
                chroma_key_color,
                bg_tolerance,
                updated_at: None,
            });
        }

        Ok(summaries)
    }

    async fn update(
        &self,
        id: &str,
        input: UpdateCombatAssetInput,
    ) -> Result<CombatAsset, AppError> {
        let existing = self
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("Ativo não encontrado: {id}")))?;

        let now = Utc::now().to_rfc3339();

        let name = input.name.unwrap_or(existing.name);
        let category = input.category.unwrap_or(existing.category);
        let category_str = category.as_str().to_string();
        let tags_json = match input.tags_json {
            Some(v) => v,
            None => existing.tags_json,
        };
        let file_path = match input.file_path {
            Some(v) => v,
            None => existing.file_path,
        };
        let thumbnail_path = match input.thumbnail_path {
            Some(v) => v,
            None => existing.thumbnail_path,
        };
        let default_width_cells = match input.default_width_cells {
            Some(v) => v,
            None => existing.default_width_cells,
        };
        let default_height_cells = match input.default_height_cells {
            Some(v) => v,
            None => existing.default_height_cells,
        };
        let chroma_key_color = match input.chroma_key_color {
            Some(v) => v,
            None => existing.chroma_key_color,
        };
        let bg_tolerance = match input.bg_tolerance {
            Some(v) => v,
            None => existing.bg_tolerance,
        };

        sqlx::query(
            r#"UPDATE assets_library
               SET name = ?2, category = ?3, tags_json = ?4, file_path = ?5,
                   thumbnail_path = ?6, default_width_cells = ?7,
                   default_height_cells = ?8, chroma_key_color = ?9,
                   bg_tolerance = ?10
               WHERE id = ?1"#,
        )
        .bind(id)
        .bind(&name)
        .bind(&category_str)
        .bind(&tags_json)
        .bind(&file_path)
        .bind(thumbnail_path.as_deref())
        .bind(default_width_cells)
        .bind(default_height_cells)
        .bind(chroma_key_color.as_deref())
        .bind(bg_tolerance)
        .execute(&self.pool.inner)
        .await?;

        Ok(CombatAsset {
            id: id.to_string(),
            campaign_id: existing.campaign_id,
            category,
            name,
            tags_json,
            file_path,
            thumbnail_path,
            default_width_cells,
            default_height_cells,
            chroma_key_color,
            bg_tolerance,
            created_at: existing.created_at,
            updated_at: Some(now),
        })
    }

    async fn delete(&self, id: &str) -> Result<(), AppError> {
        sqlx::query("DELETE FROM assets_library WHERE id = ?1")
            .bind(id)
            .execute(&self.pool.inner)
            .await?;
        Ok(())
    }
}

impl SqliteCombatAssetRepository {
    /// Converte uma linha SQL em entidade CombatAsset.
    fn row_to_asset(&self, r: &sqlx::sqlite::SqliteRow) -> CombatAsset {
        let category: String = r.get::<String, _>("category");
        let chroma_key_color: Option<String> =
            r.try_get::<Option<String>, _>("chroma_key_color").ok().flatten();
        let bg_tolerance: i32 = r.try_get("bg_tolerance").unwrap_or(30);

        CombatAsset {
            id: r.get::<String, _>("id"),
            campaign_id: r.get::<String, _>("campaign_id"),
            category: AssetCategory::from_str(&category).unwrap_or(AssetCategory::Token),
            name: r.get::<String, _>("name"),
            tags_json: r.get::<String, _>("tags_json"),
            file_path: r.get::<String, _>("file_path"),
            thumbnail_path: r
                .try_get::<Option<String>, _>("thumbnail_path")
                .ok()
                .flatten(),
            default_width_cells: r.get::<i32, _>("default_width_cells"),
            default_height_cells: r.get::<i32, _>("default_height_cells"),
            chroma_key_color,
            bg_tolerance,
            created_at: r.get::<String, _>("created_at"),
            updated_at: None,
        }
    }
}

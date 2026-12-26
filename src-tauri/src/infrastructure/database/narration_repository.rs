use crate::domain::narration::{
    CreateNarrationCanvasInput, NarrationCanvas, NarrationCanvasState,
    NarrationCanvasSummary, NarrationRepository,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use sqlx::Row;

#[derive(Debug, Clone)]
pub struct SqliteNarrationRepository {
    pool: DatabasePool,
}

impl SqliteNarrationRepository {
    pub fn new(pool: DatabasePool) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl NarrationRepository for SqliteNarrationRepository {
    async fn create(
        &self,
        input: CreateNarrationCanvasInput,
    ) -> Result<NarrationCanvas, AppError> {
        let id = uuid::Uuid::now_v7().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        // Validações básicas
        if input.title.trim().is_empty() {
            return Err(AppError::Domain(
                "título do canvas não pode ser vazio".to_string(),
            ));
        }

        sqlx::query(
            r#"INSERT INTO narration_canvases (id, campaign_id, title, viewport_json, nodes_json, edges_json, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)"#,
        )
        .bind(&id)
        .bind(&input.campaign_id)
        .bind(&input.title)
        .bind(r#"{"x":0,"y":0,"zoom":1}"#)
        .bind("[]")
        .bind("[]")
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(NarrationCanvas {
            id,
            campaign_id: input.campaign_id,
            title: input.title,
            viewport_json: r#"{"x":0,"y":0,"zoom":1}"#.to_string(),
            nodes_json: "[]".to_string(),
            edges_json: "[]".to_string(),
            updated_at: now,
        })
    }

    async fn find_by_id(
        &self,
        id: &str,
    ) -> Result<Option<NarrationCanvas>, AppError> {
        let row = sqlx::query(
            "SELECT id, campaign_id, title, viewport_json, nodes_json, edges_json, updated_at FROM narration_canvases WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| NarrationCanvas {
            id: r.get("id"),
            campaign_id: r.get("campaign_id"),
            title: r.get("title"),
            viewport_json: r.get("viewport_json"),
            nodes_json: r.get("nodes_json"),
            edges_json: r.get("edges_json"),
            updated_at: r.get("updated_at"),
        }))
    }

    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<NarrationCanvasSummary>, AppError> {
        let rows = sqlx::query(
            r#"SELECT nc.id, nc.campaign_id, nc.title, nc.updated_at,
               COUNT(n.value) as node_count,
               COUNT(e.value) as edge_count
               FROM narration_canvases nc
               LEFT JOIN json_each(nc.nodes_json) n ON 1=1
               LEFT JOIN json_each(nc.edges_json) e ON 1=1
               WHERE nc.campaign_id = ?1
               GROUP BY nc.id, nc.campaign_id, nc.title, nc.updated_at
               ORDER BY nc.updated_at DESC"#,
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| NarrationCanvasSummary {
                id: r.get("id"),
                campaign_id: r.get("campaign_id"),
                title: r.get("title"),
                updated_at: r.get("updated_at"),
                node_count: r.get::<Option<i64>, _>("node_count").unwrap_or(0),
                edge_count: r.get::<Option<i64>, _>("edge_count").unwrap_or(0),
            })
            .collect())
    }

    async fn save_state(
        &self,
        canvas_id: &str,
        input: NarrationCanvasState,
    ) -> Result<NarrationCanvas, AppError> {
        // Verifica se o canvas existe
        let _existing = self
            .find_by_id(canvas_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("canvas não encontrado: {canvas_id}")))?;

        let now = chrono::Utc::now().to_rfc3339();

        sqlx::query(
            "UPDATE narration_canvases SET viewport_json = ?1, nodes_json = ?2, edges_json = ?3, updated_at = ?4 WHERE id = ?5",
        )
        .bind(&input.viewport_json)
        .bind(&input.nodes_json)
        .bind(&input.edges_json)
        .bind(&now)
        .bind(canvas_id)
        .execute(&self.pool.inner)
        .await?;

        // Retorna o canvas atualizado
        self.find_by_id(canvas_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("canvas não encontrado: {canvas_id}")))
    }

    async fn rename(
        &self,
        canvas_id: &str,
        title: &str,
    ) -> Result<NarrationCanvas, AppError> {
        let _existing = self
            .find_by_id(canvas_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("canvas não encontrado: {canvas_id}")))?;

        if title.trim().is_empty() {
            return Err(AppError::Domain(
                "título do canvas não pode ser vazio".to_string(),
            ));
        }

        let now = chrono::Utc::now().to_rfc3339();

        sqlx::query(
            "UPDATE narration_canvases SET title = ?1, updated_at = ?2 WHERE id = ?3",
        )
        .bind(title)
        .bind(&now)
        .bind(canvas_id)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(canvas_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("canvas não encontrado: {canvas_id}")))
    }

    async fn delete(&self, id: &str) -> Result<(), AppError> {
        sqlx::query("DELETE FROM narration_canvases WHERE id = ?1")
            .bind(id)
            .execute(&self.pool.inner)
            .await?;

        Ok(())
    }
}

// ============================================================================
// DungeonMaster - Repositorio SQLite de Mapas (Passo 17/50)
// Implementacao SQLx do MapRepository para mapas mundi, regionais e grids.
// ============================================================================

use crate::domain::cartography::repository::MapRepository;
use crate::domain::cartography::{
    CreateMapInput, Map, MapSummary, MapType, UpdateMapScaleConfigInput,
    UpdatePartyPositionInput,
};use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use chrono::Utc;
use sqlx::Row;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct SqliteMapRepository {
    pool: DatabasePool,
}

impl SqliteMapRepository {
    pub fn new(pool: DatabasePool) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl MapRepository for SqliteMapRepository {
    async fn find_by_id(&self, id: &str) -> Result<Option<Map>, AppError> {
        let row = sqlx::query(
            "SELECT id, campaign_id, name, map_type, image_path, width_px, height_px,\n             scale_config_json, grid_config_json, fog_of_war_json, markers_json,\n             tile_metadata_json, created_at, updated_at\n             FROM maps WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| self.row_to_map(&r)))
    }

    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<MapSummary>, AppError> {
        let rows = sqlx::query(
            r#"SELECT id, campaign_id, name, map_type, image_path, width_px, height_px,\n             scale_config_json, grid_config_json, fog_of_war_json, markers_json,\n             tile_metadata_json, created_at, updated_at\n             FROM maps\n             WHERE campaign_id = ?1\n             ORDER BY updated_at DESC"#,
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| self.row_to_summary(&r))
            .collect())
    }

    async fn list_world_maps(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<MapSummary>, AppError> {
        let rows = sqlx::query(
            r#"SELECT id, campaign_id, name, map_type, image_path, width_px, height_px,\n             scale_config_json, grid_config_json, fog_of_war_json, markers_json,\n             tile_metadata_json, created_at, updated_at\n             FROM maps\n             WHERE campaign_id = ?1 AND map_type = 'WORLD'\n             ORDER BY updated_at DESC"#,
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| self.row_to_summary(&r))
            .collect())
    }

    async fn create(&self, input: CreateMapInput) -> Result<Map, AppError> {
        if input.name.trim().is_empty() {
            return Err(AppError::Domain("O nome do mapa nao pode ser vazio.".to_string()));
        }

        let id = Uuid::now_v7().to_string();
        let now = Utc::now().to_rfc3339();
        let map_type_str = input.map_type.as_str().to_string();
        let scale_config_json = serde_json::to_string(&crate::domain::cartography::ScaleConfig::default())
            .map_err(|e| AppError::Infrastructure(format!("falha ao serializar escala: {e}")))?;
        let grid_config_json = "{}".to_string();
        let fog_of_war_json = "{}".to_string();
        let markers_json = "[]".to_string();

        sqlx::query(
            r#"INSERT INTO maps (
                id, campaign_id, name, map_type, image_path, width_px, height_px,
                scale_config_json, grid_config_json, fog_of_war_json, markers_json,
                tile_metadata_json, created_at, updated_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)"#,
        )
        .bind(&id)
        .bind(&input.campaign_id)
        .bind(&input.name)
        .bind(&map_type_str)
        .bind(&input.image_path)
        .bind(input.width_px as i32)
        .bind(input.height_px as i32)
        .bind(&scale_config_json)
        .bind(&grid_config_json)
        .bind(&fog_of_war_json)
        .bind(&markers_json)
        .bind::<Option<String>>(None)
        .bind(&now)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(&id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("mapa nao encontrado: {id}")))
    }

    async fn update(
        &self,
        id: &str,
        name: Option<String>,
        image_path: Option<String>,
        scale_config_json: Option<String>,
        grid_config_json: Option<String>,
        fog_of_war_json: Option<String>,
        markers_json: Option<String>,
        tile_metadata_json: Option<String>,
    ) -> Result<Map, AppError> {
        let _existing = self
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("mapa nao encontrado: {id}")))?;

        let now = Utc::now().to_rfc3339();
        let current = self.find_by_id(id).await?.ok_or_else(|| {
            AppError::NotFound(format!("mapa nao encontrado: {id}"))
        })?;

        let title = name.unwrap_or(current.name);
        let image_path = image_path.unwrap_or(current.image_path);
        let scale_config_json = scale_config_json.unwrap_or(current.scale_config_json);
        let grid_config_json = grid_config_json.unwrap_or(current.grid_config_json);
        let fog_of_war_json = fog_of_war_json.unwrap_or(current.fog_of_war_json);
        let markers_json = markers_json.or(Some(current.markers_json));
        let tile_metadata_json = tile_metadata_json.or(current.tile_metadata_json);

        sqlx::query(
            r#"UPDATE maps
               SET name = ?2, image_path = ?3, scale_config_json = ?4,
                   grid_config_json = ?5, fog_of_war_json = ?6,
                   markers_json = ?7, tile_metadata_json = ?8, updated_at = ?9
               WHERE id = ?1"#,
        )
        .bind(id)
        .bind(&title)
        .bind(&image_path)
        .bind(&scale_config_json)
        .bind(&grid_config_json)
        .bind(&fog_of_war_json)
        .bind(markers_json.as_deref())
        .bind(tile_metadata_json.as_deref())
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("mapa nao encontrado: {id}")))
    }

    async fn update_scale_config(
        &self,
        input: UpdateMapScaleConfigInput,
    ) -> Result<Map, AppError> {
        let _existing = self
            .find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("mapa nao encontrado: {}", input.map_id))
            })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE maps\n               SET scale_config_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.map_id)
        .bind(&input.scale_config_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("mapa nao encontrado: {}", input.map_id)))
    }

    async fn update_party_position(
        &self,
        input: UpdatePartyPositionInput,
    ) -> Result<Map, AppError> {
        let _existing = self
            .find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("mapa nao encontrado: {}", input.map_id))
            })?;

        let now = Utc::now().to_rfc3339();
        let mut markers: Vec<crate::domain::cartography::MapMarker> =
            serde_json::from_str(&self.find_by_id(&input.map_id).await?.unwrap().markers_json)
                .unwrap_or_default();

        // Remove marcador de party existente (se houver) e insere o novo.
        markers.retain(|m| m.marker_type != "party");
        markers.push(crate::domain::cartography::MapMarker {
            id: Uuid::now_v7().to_string(),
            label: "Party".to_string(),
            x: input.x,
            y: input.y,
            marker_type: "party".to_string(),
            color: Some("#DC2626".to_string()),
            created_at: now.clone(),
            updated_at: now.clone(),
        });

        let markers_json = serde_json::to_string(&markers).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar marcadores: {e}"))
        })?;

        sqlx::query(
            "UPDATE maps\n               SET markers_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.map_id)
        .bind(&markers_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("mapa nao encontrado: {}", input.map_id)))
    }

    async fn delete(&self, id: &str) -> Result<(), AppError> {
        sqlx::query("DELETE FROM maps WHERE id = ?1")
            .bind(id)
            .execute(&self.pool.inner)
            .await?;

        Ok(())
    }

    async fn count_references(&self, map_id: &str) -> Result<u32, AppError> {
        let locations_count: (i64,) = sqlx::query_as(
            "SELECT COUNT(*) FROM locations WHERE linked_regional_map_id = ?1",
        )
        .bind(map_id)
        .fetch_one(&self.pool.inner)
        .await?;

        let battles_count: (i64,) = sqlx::query_as(
            "SELECT COUNT(*) FROM battles WHERE grid_map_id = ?1",
        )
        .bind(map_id)
        .fetch_one(&self.pool.inner)
        .await?;

        Ok((locations_count.0 + battles_count.0) as u32)
    }
}

impl SqliteMapRepository {
    fn row_to_map(&self, r: &sqlx::sqlite::SqliteRow) -> Map {
        Map {
            id: r.get::<String, _>("id"),
            campaign_id: r.get::<String, _>("campaign_id"),
            name: r.get::<String, _>("name"),
            map_type: MapType::from_str(&r.get::<String, _>("map_type"))
                .unwrap_or(MapType::Regional),
            image_path: r.get::<String, _>("image_path"),
            width_px: r.get::<i32, _>("width_px") as u32,
            height_px: r.get::<i32, _>("height_px") as u32,
            scale_config_json: r.get::<String, _>("scale_config_json"),
            grid_config_json: r.get::<String, _>("grid_config_json"),
            fog_of_war_json: r.get::<String, _>("fog_of_war_json"),
            markers_json: r.get::<String, _>("markers_json"),
            tile_metadata_json: r.get::<Option<String>, _>("tile_metadata_json"),
            created_at: r.get::<String, _>("created_at"),
            updated_at: r.get::<String, _>("updated_at"),
        }
    }

    fn row_to_summary(&self, r: &sqlx::sqlite::SqliteRow) -> MapSummary {
        MapSummary {
            id: r.get::<String, _>("id"),
            campaign_id: r.get::<String, _>("campaign_id"),
            name: r.get::<String, _>("name"),
            map_type: MapType::from_str(&r.get::<String, _>("map_type"))
                .unwrap_or(MapType::Regional),
            image_path: r.get::<String, _>("image_path"),
            width_px: r.get::<i32, _>("width_px") as u32,
            height_px: r.get::<i32, _>("height_px") as u32,
            thumbnail_path: None,
            updated_at: r.get::<String, _>("updated_at"),
        }
    }
}

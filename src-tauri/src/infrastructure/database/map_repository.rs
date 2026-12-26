// ============================================================================
// DungeonMaster - Repositorio SQLite de Mapas (Passo 17/50)
// Implementacao SQLx do MapRepository para mapas mundi, regionais e grids.
// ============================================================================

use crate::domain::cartography::repository::MapRepository;
use crate::domain::cartography::{
    CreateMapInput, DuplicateTacticalGridCommand, Map, MapSummary, MapType, MapAnnotationsDto,
    ScaleConfig, UploadTacticalGridCommand, UpdateGridConfigInput,
    UpdateMapScaleConfigInput, UpdatePartyPositionInput, WallSegment, LightSource,
    FogOfWarConfig, UpdateGridFogAndLightingCommand,
    CreateWallSegmentCommand, UpdateWallSegmentCommand, DeleteWallSegmentCommand,
    ListWallSegmentsCommand, ListWallSegmentsResponse,
    CreateLightSourceCommand, UpdateLightSourceCommand, DeleteLightSourceCommand,
    ListLightSourcesCommand, ListLightSourcesResponse,
};
use crate::error::AppError;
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
            r#"SELECT id, campaign_id, name, map_type, image_path, width_px, height_px,\n             scale_config_json, grid_config_json, fog_of_war_json, markers_json,\n             tile_metadata_json, linked_location_id, linked_location_name,\n             created_at, updated_at\n             FROM maps\n             WHERE campaign_id = ?1 AND map_type = 'WORLD'\n             ORDER BY updated_at DESC"#,
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| self.row_to_summary(&r))
            .collect())
    }

    /// Lista apenas os Mapas Regionais (map_type = REGIONAL) de uma campanha,
    /// incluindo metadados de localização vinculada e contagem de pins.
    async fn list_regional_maps(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<MapSummary>, AppError> {
        let rows = sqlx::query(
            r#"SELECT id, campaign_id, name, map_type, image_path, width_px, height_px,\n             scale_config_json, grid_config_json, fog_of_war_json, markers_json,\n             tile_metadata_json, linked_location_id, linked_location_name,\n             created_at, updated_at\n             FROM maps\n             WHERE campaign_id = ?1 AND map_type = 'REGIONAL'\n             ORDER BY updated_at DESC"#,
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        let mut summaries = Vec::new();
        for r in rows {
            let mut summary = self.row_to_summary(&r);
            // Conta pinos no log de marcadores
            let pin_count: u32 = serde_json::from_str::<Vec<serde_json::Value>>(
                &r.get::<String, _>("markers_json"),
            )
            .unwrap_or_default()
            .len() as u32;
            summary.pin_count = pin_count;
            summaries.push(summary);
        }
        Ok(summaries)
    }

    /// Lista apenas os Grids Táticos (map_type = TACTICAL_GRID) de uma campanha,
    /// incluindo thumbnail, dimensões, tipo de malha, modo de exploração e
    /// contagem de paredes/luzes configuradas.
    async fn list_tactical_grids(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<MapSummary>, AppError> {
        let rows = sqlx::query(
            r#"SELECT id, campaign_id, name, map_type, image_path, width_px, height_px,\n             scale_config_json, grid_config_json, fog_of_war_json, markers_json,\n             tile_metadata_json, linked_location_id, linked_location_name,\n             created_at, updated_at\n             FROM maps\n             WHERE campaign_id = ?1 AND map_type = 'TACTICAL_GRID'\n             ORDER BY updated_at DESC"#,
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        let mut summaries = Vec::new();
        for r in rows {
            let mut summary = self.row_to_summary(&r);
            // Conta paredes/luzes configuradas no grid_config_json (se houver)
            let wall_light_count: u32 = serde_json::from_str::<serde_json::Value>(
                &r.get::<String, _>("grid_config_json"),
            )
            .ok()
            .and_then(|v| v.get("walls").and_then(|w| w.as_array()).map(|a| a.len() as u32))
            .unwrap_or(0);
            summary.pin_count = wall_light_count;
            summaries.push(summary);
        }
        Ok(summaries)
    }

    /// Faz upload de um Grid Tático (processa imagem, gera thumbnail e inicializa
    /// grid_config_json padrão).
    async fn upload_tactical_grid(
        &self,
        input: crate::domain::cartography::UploadTacticalGridCommand,
    ) -> Result<Map, AppError> {
        if input.name.trim().is_empty() {
            return Err(AppError::Domain(
                "O nome do grid tático não pode ser vazio.".to_string(),
            ));
        }

        // Processa a imagem via ImageProcessorService é feito no caso de uso,
        // aqui apenas persistimos o mapa já com o caminho da imagem processada.
        let id = Uuid::now_v7().to_string();
        let now = Utc::now().to_rfc3339();

        // grid_config_json padrão para grid tático
        let default_grid_config = serde_json::to_string(
            &crate::domain::cartography::GridConfig::default(),
        )
        .map_err(|e| AppError::Infrastructure(format!("falha ao serializar grid: {e}")))?;

        let scale_config_json = serde_json::to_string(
            &crate::domain::cartography::ScaleConfig::default(),
        )
        .map_err(|e| AppError::Infrastructure(format!("falha ao serializar escala: {e}")))?;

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
        .bind(MapType::TacticalGrid.as_str())
        .bind(&input.image_path)
        .bind(0i32) // width_px será preenchido após processamento da imagem
        .bind(0i32) // height_px será preenchido após processamento da imagem
        .bind(&scale_config_json)
        .bind(&default_grid_config)
        .bind("{}")
        .bind("[]")
        .bind::<Option<String>>(None)
        .bind(&now)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(&id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("grid não encontrado: {id}")))
    }

    /// Atualiza a configuração completa do grid tático (malha, escala, exploração, luz).
    async fn update_grid_config(
        &self,
        input: UpdateGridConfigInput,
    ) -> Result<Map, AppError> {
        let _existing = self
            .find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("grid não encontrado: {}", input.map_id))
            })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE maps\n               SET grid_config_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.map_id)
        .bind(&input.grid_config_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("grid não encontrado: {}", input.map_id)))
    }

    /// Duplica um grid tático com um novo nome.
    async fn duplicate_tactical_grid(
        &self,
        input: crate::domain::cartography::DuplicateTacticalGridCommand,
    ) -> Result<Map, AppError> {
        let existing = self
            .find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("grid não encontrado: {}", input.map_id))
            })?;

        if existing.map_type != MapType::TacticalGrid {
            return Err(AppError::Validation(
                "apenas grids táticos podem ser duplicados como grid tático.".to_string(),
            ));
        }

        let id = Uuid::now_v7().to_string();
        let now = Utc::now().to_rfc3339();

        sqlx::query(
            r#"INSERT INTO maps (
                id, campaign_id, name, map_type, image_path, width_px, height_px,
                scale_config_json, grid_config_json, fog_of_war_json, markers_json,
                tile_metadata_json, created_at, updated_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)"#,
        )
        .bind(&id)
        .bind(&existing.campaign_id)
        .bind(&input.new_name)
        .bind(MapType::TacticalGrid.as_str())
        .bind(&existing.image_path)
        .bind(existing.width_px as i32)
        .bind(existing.height_px as i32)
        .bind(&existing.scale_config_json)
        .bind(&existing.grid_config_json)
        .bind(&existing.fog_of_war_json)
        .bind(&existing.markers_json)
        .bind(&existing.tile_metadata_json)
        .bind(&now)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(&id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("grid não encontrado: {id}")))
    }

    /// Vincula ou desvincula um mapa de uma localização na tabela `locations`.
    /// Atualiza tanto `maps.linked_location_id` quanto `locations.linked_regional_map_id`
    /// de forma transacional.
    async fn link_map_to_location(
        &self,
        map_id: &str,
        location_id: Option<String>,
    ) -> Result<Map, AppError> {
        let _existing = self
            .find_by_id(map_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("mapa não encontrado: {map_id}")))?;

        let now = Utc::now().to_rfc3339();

        // Inicia transação atômica
        let mut tx = self.pool.begin().await?;

        // Atualiza o mapa com o novo location_id
        sqlx::query(
            "UPDATE maps\n               SET linked_location_id = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(map_id)
        .bind(&location_id)
        .bind(&now)
        .execute(&mut *tx)
        .await?;

        // Se há um location_id, atualiza também a tabela locations
        if let Some(loc_id) = &location_id {
            // Primeiro remove qualquer vínculo anterior desse local com outro mapa
            sqlx::query(
                "UPDATE locations SET linked_regional_map_id = NULL WHERE linked_regional_map_id = ?1",
            )
            .bind(map_id)
            .execute(&mut *tx)
            .await?;

            // Vincula o novo mapa a este local
            sqlx::query(
                "UPDATE locations\n               SET linked_regional_map_id = ?2, updated_at = ?3\n               WHERE id = ?1",
            )
            .bind(loc_id)
            .bind(map_id)
            .bind(&now)
            .execute(&mut *tx)
            .await?;
        }

        tx.commit().await?;

        self.find_by_id(map_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("mapa não encontrado: {map_id}")))
    }

    /// Atualiza o nome (e possivelmente outros metadados) de um mapa.
    async fn update_map_metadata(
        &self,
        map_id: &str,
        name: String,
    ) -> Result<Map, AppError> {
        let _existing = self
            .find_by_id(map_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("mapa não encontrado: {map_id}")))?;

        let now = Utc::now().to_rfc3339();

        sqlx::query(
            "UPDATE maps\n               SET name = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(map_id)
        .bind(&name)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(map_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("mapa não encontrado: {map_id}")))
    }

    async fn create(
        &self,
        input: CreateMapInput,
    ) -> Result<Map, AppError> {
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
            icon_name: None,
            color: Some("#DC2626".to_string()),
            discovery_status: None,
            linked_location_id: None,
            gm_notes: None,
            visible_to_players: true,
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

    async fn save_map_annotations(
        &self,
        map_id: &str,
        annotations: MapAnnotationsDto,
    ) -> Result<Map, AppError> {
        let _existing = self
            .find_by_id(map_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("mapa nao encontrado: {map_id}"))
            })?;

        let now = Utc::now().to_rfc3339();

        // Converte pins para MapMarker (mantendo compatibilidade com markers_json).
        let markers: Vec<crate::domain::cartography::MapMarker> = annotations
            .pins
            .into_iter()
            .map(|pin| crate::domain::cartography::MapMarker {
                id: pin.id,
                label: pin.label,
                x: pin.x,
                y: pin.y,
                marker_type: "pin".to_string(),
                icon_name: pin.icon_name,
                color: pin.color,
                discovery_status: Some(pin.discovery_status),
                linked_location_id: pin.linked_location_id,
                gm_notes: pin.gm_notes,
                visible_to_players: pin.visible_to_players,
                created_at: pin.created_at,
                updated_at: pin.updated_at,
            })
            .collect();

        let markers_json = serde_json::to_string(&markers).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar marcadores: {e}"))
        })?;
        let territories_json = serde_json::to_string(&annotations.territories).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar territorios: {e}"))
        })?;
        let routes_json = serde_json::to_string(&annotations.saved_routes).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar rotas: {e}"))
        })?;

        sqlx::query(
            "UPDATE maps\n               SET markers_json = ?2, territories_json = ?3,\n                   routes_json = ?4, updated_at = ?5\n               WHERE id = ?1",
        )
        .bind(map_id)
        .bind(&markers_json)
        .bind(&territories_json)
        .bind(&routes_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(map_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("mapa nao encontrado: {map_id}")))
    }

    /// Atualiza o fog_of_war_json com configuracao de nevoa, paredes e luzes.
    async fn update_grid_fog_and_lighting(
        &self,
        input: UpdateGridFogAndLightingCommand,
    ) -> Result<Map, AppError> {
        let _existing = self
            .find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("grid nao encontrado: {}", input.map_id))
            })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE maps\n               SET fog_of_war_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.map_id)
        .bind(&input.fog_of_war_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("grid nao encontrado: {}", input.map_id)))
    }

    /// Lista todos os segmentos de parede de um grid tatico.
    async fn list_wall_segments(
        &self,
        input: ListWallSegmentsCommand,
    ) -> Result<ListWallSegmentsResponse, AppError> {
        let map = self
            .find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("grid nao encontrado: {}", input.map_id))
            })?;

        let config: FogOfWarConfig = serde_json::from_str(&map.fog_of_war_json)
            .unwrap_or_default();

        Ok(ListWallSegmentsResponse {
            walls: config.wall_segments,
        })
    }

    /// Cria um novo segmento de parede.
    async fn create_wall_segment(
        &self,
        input: CreateWallSegmentCommand,
    ) -> Result<WallSegment, AppError> {
        let map = self
            .find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("grid nao encontrado: {}", input.map_id))
            })?;

        let mut config: FogOfWarConfig = serde_json::from_str(&map.fog_of_war_json)
            .unwrap_or_default();

        let id = Uuid::now_v7().to_string();
        let now = Utc::now().to_rfc3339();

        let wall = WallSegment {
            id: id.clone(),
            map_id: input.map_id.clone(),
            wall_type: input.wall_type,
            door_state: input.door_state,
            x1: input.x1,
            y1: input.y1,
            x2: input.x2,
            y2: input.y2,
            thickness_px: input.thickness_px.unwrap_or(4.0),
            is_active: input.is_active.unwrap_or(true),
            gm_notes: input.gm_notes,
            created_at: now.clone(),
            updated_at: now,
        };

        config.wall_segments.push(wall.clone());

        let fog_json = serde_json::to_string(&config).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar fog_of_war: {e}"))
        })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE maps\n               SET fog_of_war_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.map_id)
        .bind(&fog_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(wall)
    }

    /// Atualiza um segmento de parede existente.
    async fn update_wall_segment(
        &self,
        input: UpdateWallSegmentCommand,
    ) -> Result<WallSegment, AppError> {
        let map = self
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("parede nao encontrada: {}", input.id))
            })?;

        let mut config: FogOfWarConfig = serde_json::from_str(&map.fog_of_war_json)
            .unwrap_or_default();

        let wall_idx = config
            .wall_segments
            .iter()
            .position(|w| w.id == input.id)
            .ok_or_else(|| {
                AppError::NotFound(format!("parede nao encontrada: {}", input.id))
            })?;

        let wall = &mut config.wall_segments[wall_idx];
        if let Some(wall_type) = input.wall_type {
            wall.wall_type = wall_type;
        }
        if let Some(door_state) = input.door_state {
            wall.door_state = Some(door_state);
        }
        if let Some(x1) = input.x1 {
            wall.x1 = x1;
        }
        if let Some(y1) = input.y1 {
            wall.y1 = y1;
        }
        if let Some(x2) = input.x2 {
            wall.x2 = x2;
        }
        if let Some(y2) = input.y2 {
            wall.y2 = y2;
        }
        if let Some(thickness) = input.thickness_px {
            wall.thickness_px = thickness;
        }
        if let Some(is_active) = input.is_active {
            wall.is_active = is_active;
        }
        if let Some(notes) = input.gm_notes {
            wall.gm_notes = Some(notes);
        }
        wall.updated_at = Utc::now().to_rfc3339();

        let fog_json = serde_json::to_string(&config).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar fog_of_war: {e}"))
        })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE maps\n               SET fog_of_war_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&map.id)
        .bind(&fog_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(config.wall_segments[wall_idx].clone())
    }

    /// Exclui um segmento de parede pelo ID.
    async fn delete_wall_segment(
        &self,
        input: DeleteWallSegmentCommand,
    ) -> Result<(), AppError> {
        let map = self
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("parede nao encontrada: {}", input.id))
            })?;

        let mut config: FogOfWarConfig = serde_json::from_str(&map.fog_of_war_json)
            .unwrap_or_default();

        config
            .wall_segments
            .retain(|w| w.id != input.id);

        let fog_json = serde_json::to_string(&config).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar fog_of_war: {e}"))
        })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE maps\n               SET fog_of_war_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&map.id)
        .bind(&fog_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(())
    }

    /// Lista todas as fontes de luz de um grid tatico.
    async fn list_light_sources(
        &self,
        input: ListLightSourcesCommand,
    ) -> Result<ListLightSourcesResponse, AppError> {
        let map = self
            .find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("grid nao encontrado: {}", input.map_id))
            })?;

        let config: FogOfWarConfig = serde_json::from_str(&map.fog_of_war_json)
            .unwrap_or_default();

        Ok(ListLightSourcesResponse {
            lights: config.light_sources,
        })
    }

    /// Cria uma nova fonte de luz.
    async fn create_light_source(
        &self,
        input: CreateLightSourceCommand,
    ) -> Result<LightSource, AppError> {
        let map = self
            .find_by_id(&input.map_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("grid nao encontrado: {}", input.map_id))
            })?;

        let mut config: FogOfWarConfig = serde_json::from_str(&map.fog_of_war_json)
            .unwrap_or_default();

        let id = Uuid::now_v7().to_string();
        let now = Utc::now().to_rfc3339();

        let light = LightSource {
            id: id.clone(),
            map_id: input.map_id.clone(),
            name: input.name,
            x: input.x,
            y: input.y,
            transport_mode: input.transport_mode,
            bright_radius_px: input.bright_radius_px,
            dim_radius_px: input.dim_radius_px,
            color: input.color,
            bright_intensity: input.bright_intensity.unwrap_or(1.0),
            dim_intensity: input.dim_intensity.unwrap_or(0.4),
            cone_angle_deg: input.cone_angle_deg,
            cone_direction_deg: input.cone_direction_deg,
            animation: input.animation.unwrap_or_else(|| "NONE".to_string()),
            animation_speed: input.animation_speed.unwrap_or(1.0),
            is_active: input.is_active.unwrap_or(true),
            carrier_token_id: input.carrier_token_id,
            created_at: now.clone(),
            updated_at: now,
        };

        config.light_sources.push(light.clone());

        let fog_json = serde_json::to_string(&config).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar fog_of_war: {e}"))
        })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE maps\n               SET fog_of_war_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.map_id)
        .bind(&fog_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(light)
    }

    /// Atualiza uma fonte de luz existente.
    async fn update_light_source(
        &self,
        input: UpdateLightSourceCommand,
    ) -> Result<LightSource, AppError> {
        let map = self
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("luz nao encontrada: {}", input.id))
            })?;

        let mut config: FogOfWarConfig = serde_json::from_str(&map.fog_of_war_json)
            .unwrap_or_default();

        let light_idx = config
            .light_sources
            .iter()
            .position(|l| l.id == input.id)
            .ok_or_else(|| {
                AppError::NotFound(format!("luz nao encontrada: {}", input.id))
            })?;

        let light = &mut config.light_sources[light_idx];
        if let Some(name) = input.name {
            light.name = name;
        }
        if let Some(x) = input.x {
            light.x = x;
        }
        if let Some(y) = input.y {
            light.y = y;
        }
        if let Some(transport_mode) = input.transport_mode {
            light.transport_mode = transport_mode;
        }
        if let Some(bright_radius) = input.bright_radius_px {
            light.bright_radius_px = bright_radius;
        }
        if let Some(dim_radius) = input.dim_radius_px {
            light.dim_radius_px = dim_radius;
        }
        if let Some(color) = input.color {
            light.color = color;
        }
        if let Some(bright_intensity) = input.bright_intensity {
            light.bright_intensity = bright_intensity;
        }
        if let Some(dim_intensity) = input.dim_intensity {
            light.dim_intensity = dim_intensity;
        }
        if let Some(cone_angle) = input.cone_angle_deg {
            light.cone_angle_deg = Some(cone_angle);
        }
        if let Some(cone_direction) = input.cone_direction_deg {
            light.cone_direction_deg = Some(cone_direction);
        }
        if let Some(animation) = input.animation {
            light.animation = animation;
        }
        if let Some(animation_speed) = input.animation_speed {
            light.animation_speed = animation_speed;
        }
        if let Some(is_active) = input.is_active {
            light.is_active = is_active;
        }
        if let Some(carrier_token_id) = input.carrier_token_id {
            light.carrier_token_id = Some(carrier_token_id);
        }
        light.updated_at = Utc::now().to_rfc3339();

        let fog_json = serde_json::to_string(&config).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar fog_of_war: {e}"))
        })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE maps\n               SET fog_of_war_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&map.id)
        .bind(&fog_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(config.light_sources[light_idx].clone())
    }

    /// Exclui uma fonte de luz pelo ID.
    async fn delete_light_source(
        &self,
        input: DeleteLightSourceCommand,
    ) -> Result<(), AppError> {
        let map = self
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("luz nao encontrada: {}", input.id))
            })?;

        let mut config: FogOfWarConfig = serde_json::from_str(&map.fog_of_war_json)
            .unwrap_or_default();

        config
            .light_sources
            .retain(|l| l.id != input.id);

        let fog_json = serde_json::to_string(&config).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar fog_of_war: {e}"))
        })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE maps\n               SET fog_of_war_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&map.id)
        .bind(&fog_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(())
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

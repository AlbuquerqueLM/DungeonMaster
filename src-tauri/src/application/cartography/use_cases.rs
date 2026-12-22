// ============================================================================
// DungeonMaster — Casos de Uso de Cartografia (Passo 17/50)
// Orquestracao sobre MapRepository para mapas mundi, regionais e grids.
// ============================================================================

use crate::application::cartography::dto::{
    CreateMapCommand, CreateMapResponse, DeleteMapCommand, DeleteMapResponse,
    GetMapResponse, ListMapsResponse, UpdateMapScaleConfigCommand,
    UpdateMapScaleConfigResponse, UpdatePartyPositionCommand,
    UpdatePartyPositionResponse, UploadWorldMapCommand, UploadWorldMapResponse,
};
use crate::domain::cartography::repository::MapRepository;
use crate::domain::cartography::{
    CreateMapInput, MapMarker, MapType, TileMetadata,
};
use crate::infrastructure::database::map_repository::SqliteMapRepository;
use crate::infrastructure::media::tile_generator::MapTileGenerator;
use uuid::Uuid;

/// Caso de uso: listar mapas de uma campanha.
pub struct ListMapsUseCase {
    repo: SqliteMapRepository,
}

impl ListMapsUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        campaign_id: &str,
        map_type: Option<MapType>,
    ) -> Result<ListMapsResponse, crate::error::AppError> {
        let maps = match map_type {
            Some(MapType::World) => self.repo.list_world_maps(campaign_id).await?,
            _ => self.repo.list_by_campaign(campaign_id).await?,
        };
        Ok(ListMapsResponse {
            maps,
        })
    }
}

/// Caso de uso: obter mapa por ID.
pub struct GetMapUseCase {
    repo: SqliteMapRepository,
}

impl GetMapUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        id: &str,
    ) -> Result<GetMapResponse, crate::error::AppError> {
        let map = self
            .repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("mapa não encontrado: {id}")))?;
        Ok(GetMapResponse { map })
    }
}

/// Caso de uso: criar mapa.
pub struct CreateMapUseCase {
    repo: SqliteMapRepository,
}

impl CreateMapUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: CreateMapCommand,
    ) -> Result<CreateMapResponse, crate::error::AppError> {
        let domain_input: CreateMapInput = input.into();
        let map = self.repo.create(domain_input).await?;
        Ok(CreateMapResponse { map })
    }
}

/// Caso de uso: upload de mapa mundi (fatia imagem e gera tiles).
pub struct UploadWorldMapUseCase {
    repo: SqliteMapRepository,
    tile_generator: MapTileGenerator,
}

impl UploadWorldMapUseCase {
    pub fn new(repo: SqliteMapRepository, tile_generator: MapTileGenerator) -> Self {
        Self {
            repo,
            tile_generator,
        }
    }

    pub async fn execute(
        &self,
        input: UploadWorldMapCommand,
    ) -> Result<UploadWorldMapResponse, crate::error::AppError> {
        // Regra de negocio: apenas 1 Mapa Mundi ativo por campanha.
        let world_maps = self.repo.list_world_maps(&input.campaign_id).await?;
        if !world_maps.is_empty() {
            return Err(crate::error::AppError::Domain(
                "ja existe um Mapa Mundi ativo nesta campanha. Substitua o existente."
                    .to_string(),
            ));
        }

        // Fatia a imagem em tiles e gera thumbnail.
        let tile_result = self
            .tile_generator
            .tile_map_image(&Uuid::now_v7().to_string(), &input.image_bytes)?;

        let tile_dir = tile_result.tile_dir.clone();
        let tile_metadata = TileMetadata {
            cols: tile_result.cols,
            rows: tile_result.rows,
            tile_size: tile_result.tile_size,
            total_width_px: tile_result.total_width_px,
            total_height_px: tile_result.total_height_px,
            tile_dir: tile_dir.clone(),
        };
        let tile_metadata_json = serde_json::to_string(&tile_metadata).map_err(|e| {
            crate::error::AppError::Infrastructure(format!(
                "falha ao serializar metadados de tiles: {e}"
            ))
        })?;

        let map = self
            .repo
            .create(CreateMapInput {
                campaign_id: input.campaign_id.clone(),
                name: input.map_name,
                map_type: MapType::World,
                image_path: tile_result.tile_dir,
                width_px: tile_result.total_width_px,
                height_px: tile_result.total_height_px,
            })
            .await?;

        // Atualiza com metadados de tiles.
        let map = self
            .repo
            .update(
                &map.id,
                None,
                Some(tile_dir.clone()),
                None,
                None,
                None,
                None,
                Some(tile_metadata_json),
            )
            .await?;

        Ok(UploadWorldMapResponse {
            map,
            tile_metadata,
        })
    }
}

/// Caso de uso: atualizar configuracao de escala de mapa.
pub struct UpdateMapScaleConfigUseCase {
    repo: SqliteMapRepository,
}

impl UpdateMapScaleConfigUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdateMapScaleConfigCommand,
    ) -> Result<UpdateMapScaleConfigResponse, crate::error::AppError> {
        let map = self
            .repo
            .update_scale_config(input.into())
            .await?;
        Ok(UpdateMapScaleConfigResponse { map })
    }
}

/// Caso de uso: atualizar posicao da party no mapa.
pub struct UpdatePartyPositionUseCase {
    repo: SqliteMapRepository,
}

impl UpdatePartyPositionUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdatePartyPositionCommand,
    ) -> Result<UpdatePartyPositionResponse, crate::error::AppError> {
        let map = self
            .repo
            .update_party_position(input.into())
            .await?;
        // A posicao e lida dos marcadores (marker_type = "party").
        let (x, y, location_id) = extract_party_position(&map);
        Ok(UpdatePartyPositionResponse {
            map_id: map.id,
            x,
            y,
            current_location_id: location_id,
        })
    }
}

/// Caso de uso: excluir mapa.
pub struct DeleteMapUseCase {
    repo: SqliteMapRepository,
}

impl DeleteMapUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: DeleteMapCommand,
    ) -> Result<DeleteMapResponse, crate::error::AppError> {
        let refs = self.repo.count_references(&input.id).await?;
        if refs > 0 {
            return Err(crate::error::AppError::Domain(
                "nao e possivel excluir um mapa referenciado por outras entidades."
                    .to_string(),
            ));
        }
        self.repo.delete(&input.id).await?;
        Ok(DeleteMapResponse {
            id: input.id,
            success: true,
        })
    }
}

/// Extrai a posicao da party dos marcadores do mapa (marker_type = "party").
fn extract_party_position(map: &crate::domain::cartography::Map) -> (f64, f64, Option<String>) {
    let markers: Vec<MapMarker> = serde_json::from_str(&map.markers_json).unwrap_or_default();
    if let Some(party) = markers.iter().find(|m| m.marker_type == "party") {
        (party.x, party.y, None)
    } else {
        (0.0, 0.0, None)
    }
}

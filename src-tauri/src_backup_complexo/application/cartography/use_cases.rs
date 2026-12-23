// ============================================================================
// DungeonMaster — Casos de Uso de Cartografia (Passo 17/50)
// Orquestracao sobre MapRepository para mapas mundi, regionais e grids.
// ============================================================================

use crate::application::cartography::dto::{
    CreateMapCommand, CreateMapResponse, CreateRegionalMapCommand, CreateRegionalMapResponse,
    DeleteMapCommand, DeleteMapResponse, GetMapResponse, ListMapsResponse,
    LinkMapToLocationCommand, LinkMapToLocationResponse,
    UpdateMapMetadataCommand, UpdateMapMetadataResponse,
    UpdateMapScaleConfigCommand, UpdateMapScaleConfigResponse,
    UpdatePartyPositionCommand, UpdatePartyPositionResponse, UploadWorldMapCommand,
    UploadWorldMapResponse,
    UploadTacticalGridCommand, UploadTacticalGridResponse,
    DuplicateTacticalGridCommand, DuplicateTacticalGridResponse,
    UpdateGridConfigCommand, UpdateGridConfigResponse,
    ListTacticalGridsFilters, ListTacticalGridsResponse,
    UpdateGridFogAndLightingCommand, UpdateGridFogAndLightingResponse,
    ListWallSegmentsCommand, ListWallSegmentsResponse,
    CreateWallSegmentCommand, CreateWallSegmentResponse,
    UpdateWallSegmentCommand, UpdateWallSegmentResponse,
    DeleteWallSegmentCommand, DeleteWallSegmentResponse,
    ListLightSourcesCommand, ListLightSourcesResponse,
    CreateLightSourceCommand, CreateLightSourceResponse,
    UpdateLightSourceCommand, UpdateLightSourceResponse,
    DeleteLightSourceCommand, DeleteLightSourceResponse,
};
use crate::infrastructure::database::map_repository::SqliteMapRepository;
use crate::domain::cartography::repository::MapRepository;
use crate::domain::cartography::{MapType, FogOfWarConfig, WallSegment, LightSource};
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

/// Caso de uso: salvar anotações do mapa (pins, territórios, rotas).
pub struct SaveMapAnnotationsUseCase {
    repo: SqliteMapRepository,
}

impl SaveMapAnnotationsUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: SaveMapAnnotationsCommand,
    ) -> Result<SaveMapAnnotationsResponse, crate::error::AppError> {
        let map_id = input.map_id.clone();
        let domain_input: crate::domain::cartography::MapAnnotationsDto = input.into();
        self.repo
            .save_map_annotations(&map_id, domain_input)
            .await?;
        Ok(SaveMapAnnotationsResponse {
            map_id,
            success: true,
        })
    }
}

    /// Caso de uso: listar mapas regionais de uma campanha (com metadados de localização vinculada
    /// e contagem de pins).
    pub struct ListRegionalMapsUseCase {
        repo: SqliteMapRepository,
    }

    impl ListRegionalMapsUseCase {
        pub fn new(repo: SqliteMapRepository) -> Self {
            Self { repo }
        }

        pub async fn execute(
            &self,
            campaign_id: &str,
        ) -> Result<ListMapsResponse, crate::error::AppError> {
            let maps = self.repo.list_regional_maps(campaign_id).await?;
            Ok(ListMapsResponse { maps })
        }
    }

    /// Caso de uso: criar um mapa regional (fatia imagem e gera tiles).
    pub struct CreateRegionalMapUseCase {
        repo: SqliteMapRepository,
        tile_generator: MapTileGenerator,
    }

    impl CreateRegionalMapUseCase {
        pub fn new(repo: SqliteMapRepository, tile_generator: MapTileGenerator) -> Self {
            Self {
                repo,
                tile_generator,
            }
        }

        pub async fn execute(
            &self,
            input: CreateRegionalMapCommand,
        ) -> Result<CreateRegionalMapResponse, crate::error::AppError> {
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
                .create(crate::domain::cartography::CreateMapInput {
                    campaign_id: input.campaign_id.clone(),
                    name: input.name.clone(),
                    map_type: MapType::Regional,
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

                // Vincula à localização se informado.
                if let Some(loc_id) = &input.linked_location_id {
                    self.repo
                        .link_map_to_location(&map.id, Some(loc_id.clone()))
                        .await?;
                }

                Ok(CreateRegionalMapResponse {
                    map,
                    tile_metadata,
                })
            }
    }

    /// Caso de uso: vincular ou desvincular um mapa de uma localização.
    pub struct LinkMapToLocationUseCase {
        repo: SqliteMapRepository,
    }

    impl LinkMapToLocationUseCase {
        pub fn new(repo: SqliteMapRepository) -> Self {
            Self { repo }
        }

        pub async fn execute(
            &self,
            input: LinkMapToLocationCommand,
        ) -> Result<LinkMapToLocationResponse, crate::error::AppError> {
            let map = self
                .repo
                .link_map_to_location(&input.map_id, input.location_id)
                .await?;
            Ok(LinkMapToLocationResponse { map })
        }
    }

    /// Caso de uso: atualizar metadados de mapa (nome).
    pub struct UpdateMapMetadataUseCase {
        repo: SqliteMapRepository,
    }

    impl UpdateMapMetadataUseCase {
        pub fn new(repo: SqliteMapRepository) -> Self {
            Self { repo }
        }

        pub async fn execute(
            &self,
            input: UpdateMapMetadataCommand,
        ) -> Result<UpdateMapMetadataResponse, crate::error::AppError> {
            let map = self
                .repo
                .update_map_metadata(&input.map_id, input.name)
                .await?;
            Ok(UpdateMapMetadataResponse { map })
        }
    }
}

/// Caso de uso: listar grids táticos de uma campanha.
pub struct ListTacticalGridsUseCase {
    repo: SqliteMapRepository,
}

impl ListTacticalGridsUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        campaign_id: &str,
        filters: Option<ListTacticalGridsFilters>,
    ) -> Result<ListTacticalGridsResponse, crate::error::AppError> {
        let mut maps = self.repo.list_tactical_grids(campaign_id).await?;

        // Aplica filtros adicionais no frontend-friendly.
        if let Some(f) = filters {
            if let Some(grid_type) = &f.grid_type {
                maps.retain(|m| {
                    m.map_type.as_str() == grid_type
                });
            }
            // exploração e iluminação são lidas do grid_config_json
            if let Some(exploration_mode) = &f.exploration_mode {
                maps.retain(|m| {
                    serde_json::from_str::<serde_json::Value>(&m.grid_config_json)
                        .ok()
                        .and_then(|v| v.get("exploration_mode").and_then(|e| e.as_str()))
                        == Some(exploration_mode)
                });
            }
            if let Some(ambient_light) = &f.ambient_light {
                maps.retain(|m| {
                    serde_json::from_str::<serde_json::Value>(&m.grid_config_json)
                        .ok()
                        .and_then(|v| v.get("ambient_light").and_then(|e| e.as_str()))
                        == Some(ambient_light)
                });
            }
        }

        Ok(ListTacticalGridsResponse { maps })
    }
}

/// Caso de uso: fazer upload de um grid tático (processa imagem e gera tiles).
pub struct UploadTacticalGridUseCase {
    repo: SqliteMapRepository,
    tile_generator: MapTileGenerator,
}

impl UploadTacticalGridUseCase {
    pub fn new(repo: SqliteMapRepository, tile_generator: MapTileGenerator) -> Self {
        Self {
            repo,
            tile_generator,
        }
    }

    pub async fn execute(
        &self,
        input: UploadTacticalGridCommand,
    ) -> Result<UploadTacticalGridResponse, crate::error::AppError> {
        if input.name.trim().is_empty() {
            return Err(crate::error::AppError::Domain(
                "O nome do grid tático não pode ser vazio.".to_string(),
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

        let default_grid_config = serde_json::to_string(
            &crate::domain::cartography::GridConfig::default(),
        )
        .map_err(|e| crate::error::AppError::Infrastructure(format!("{e}")))?;

        let scale_config_json = serde_json::to_string(
            &crate::domain::cartography::ScaleConfig::default(),
        )
        .map_err(|e| crate::error::AppError::Infrastructure(format!("{e}")))?;

        let map = self
            .repo
            .create(crate::domain::cartography::CreateMapInput {
                campaign_id: input.campaign_id.clone(),
                name: input.name.clone(),
                map_type: MapType::TacticalGrid,
                image_path: tile_result.tile_dir,
                width_px: tile_result.total_width_px,
                height_px: tile_result.total_height_px,
            })
            .await?;

        // Atualiza com metadados de tiles e configuração padrão de grid.
        let map = self
            .repo
            .update(
                &map.id,
                None,
                Some(tile_dir.clone()),
                Some(scale_config_json),
                Some(default_grid_config),
                None,
                None,
                Some(tile_metadata_json),
            )
            .await?;

        Ok(UploadTacticalGridResponse {
            map,
            tile_metadata,
        })
    }
}

/// Caso de uso: atualizar configuração de grid tático.
pub struct UpdateGridConfigUseCase {
    repo: SqliteMapRepository,
}

impl UpdateGridConfigUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdateGridConfigCommand,
    ) -> Result<UpdateGridConfigResponse, crate::error::AppError> {
        // Valida o JSON da configuração de grid.
        serde_json::from_str::<crate::domain::cartography::GridConfig>(&input.grid_config_json)
            .map_err(|e| {
                crate::error::AppError::Validation(format!(
                    "configuração de grid inválida: {e}"
                ))
            })?;

        let map = self
            .repo
            .update_grid_config(input.into())
            .await?;

        Ok(UpdateGridConfigResponse { map })
    }
}

/// Caso de uso: duplicar grid tático.
pub struct DuplicateTacticalGridUseCase {
    repo: SqliteMapRepository,
}

impl DuplicateTacticalGridUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: DuplicateTacticalGridCommand,
    ) -> Result<DuplicateTacticalGridResponse, crate::error::AppError> {
        if input.new_name.trim().is_empty() {
            return Err(crate::error::AppError::Domain(
                "O novo nome do grid não pode ser vazio.".to_string(),
            ));
        }

        let map = self.repo.duplicate_tactical_grid(input.into()).await?;
        Ok(DuplicateTacticalGridResponse { map })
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

/// Caso de uso: atualizar fog_of_war_json com configuracao de nevoa, paredes e luzes.
pub struct UpdateGridFogAndLightingUseCase {
    repo: SqliteMapRepository,
}

impl UpdateGridFogAndLightingUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdateGridFogAndLightingCommand,
    ) -> Result<UpdateGridFogAndLightingResponse, crate::error::AppError> {
        // Valida o JSON como FogOfWarConfig.
        serde_json::from_str::<FogOfWarConfig>(&input.fog_of_war_json)
            .map_err(|e| {
                crate::error::AppError::Validation(format!(
                    "configuracao de nevoa de guerra invalida: {e}"
                ))
            })?;

        let map = self.repo.update_grid_fog_and_lighting(input.into()).await?;
        Ok(UpdateGridFogAndLightingResponse {
            map_id: map.id,
        })
    }
}

/// Caso de uso: listar segmentos de parede de um grid.
pub struct ListWallSegmentsUseCase {
    repo: SqliteMapRepository,
}

impl ListWallSegmentsUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ListWallSegmentsCommand,
    ) -> Result<ListWallSegmentsResponse, crate::error::AppError> {
        self.repo.list_wall_segments(input.into()).await
    }
}

/// Caso de uso: criar segmento de parede.
pub struct CreateWallSegmentUseCase {
    repo: SqliteMapRepository,
}

impl CreateWallSegmentUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: CreateWallSegmentCommand,
    ) -> Result<CreateWallSegmentResponse, crate::error::AppError> {
        let wall = self.repo.create_wall_segment(input.into()).await?;
        Ok(CreateWallSegmentResponse { wall })
    }
}

/// Caso de uso: atualizar segmento de parede.
pub struct UpdateWallSegmentUseCase {
    repo: SqliteMapRepository,
}

impl UpdateWallSegmentUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdateWallSegmentCommand,
    ) -> Result<UpdateWallSegmentResponse, crate::error::AppError> {
        let wall = self.repo.update_wall_segment(input.into()).await?;
        Ok(UpdateWallSegmentResponse { wall })
    }
}

/// Caso de uso: excluir segmento de parede.
pub struct DeleteWallSegmentUseCase {
    repo: SqliteMapRepository,
}

impl DeleteWallSegmentUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: DeleteWallSegmentCommand,
    ) -> Result<DeleteWallSegmentResponse, crate::error::AppError> {
        self.repo.delete_wall_segment(input.into()).await?;
        Ok(DeleteWallSegmentResponse {
            id: input.id,
            success: true,
        })
    }
}

/// Caso de uso: listar fontes de luz de um grid.
pub struct ListLightSourcesUseCase {
    repo: SqliteMapRepository,
}

impl ListLightSourcesUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ListLightSourcesCommand,
    ) -> Result<ListLightSourcesResponse, crate::error::AppError> {
        self.repo.list_light_sources(input.into()).await
    }
}

/// Caso de uso: criar fonte de luz.
pub struct CreateLightSourceUseCase {
    repo: SqliteMapRepository,
}

impl CreateLightSourceUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: CreateLightSourceCommand,
    ) -> Result<CreateLightSourceResponse, crate::error::AppError> {
        let light = self.repo.create_light_source(input.into()).await?;
        Ok(CreateLightSourceResponse { light })
    }
}

/// Caso de uso: atualizar fonte de luz.
pub struct UpdateLightSourceUseCase {
    repo: SqliteMapRepository,
}

impl UpdateLightSourceUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdateLightSourceCommand,
    ) -> Result<UpdateLightSourceResponse, crate::error::AppError> {
        let light = self.repo.update_light_source(input.into()).await?;
        Ok(UpdateLightSourceResponse { light })
    }
}

/// Caso de uso: excluir fonte de luz.
pub struct DeleteLightSourceUseCase {
    repo: SqliteMapRepository,
}

impl DeleteLightSourceUseCase {
    pub fn new(repo: SqliteMapRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: DeleteLightSourceCommand,
    ) -> Result<DeleteLightSourceResponse, crate::error::AppError> {
        self.repo.delete_light_source(input.into()).await?;
        Ok(DeleteLightSourceResponse {
            id: input.id,
            success: true,
        })
    }
}

/// Converte application DTOs para domain commands (From impls).
impl From<UpdateGridFogAndLightingCommand>
    for crate::domain::cartography::UpdateGridFogAndLightingCommand
{
    fn from(cmd: UpdateGridFogAndLightingCommand) -> Self {
        Self {
            map_id: cmd.map_id,
            fog_of_war_json: cmd.fog_of_war_json,
        }
    }
}

impl From<ListWallSegmentsCommand>
    for crate::domain::cartography::ListWallSegmentsCommand
{
    fn from(cmd: ListWallSegmentsCommand) -> Self {
        Self { map_id: cmd.map_id }
    }
}

impl From<CreateWallSegmentCommand>
    for crate::domain::cartography::CreateWallSegmentCommand
{
    fn from(cmd: CreateWallSegmentCommand) -> Self {
        Self {
            map_id: cmd.map_id,
            wall_type: cmd.wall_type,
            door_state: cmd.door_state,
            x1: cmd.x1,
            y1: cmd.y1,
            x2: cmd.x2,
            y2: cmd.y2,
            thickness_px: cmd.thickness_px,
            is_active: cmd.is_active,
            gm_notes: cmd.gm_notes,
        }
    }
}

impl From<UpdateWallSegmentCommand>
    for crate::domain::cartography::UpdateWallSegmentCommand
{
    fn from(cmd: UpdateWallSegmentCommand) -> Self {
        Self {
            id: cmd.id,
            wall_type: cmd.wall_type,
            door_state: cmd.door_state,
            x1: cmd.x1,
            y1: cmd.y1,
            x2: cmd.x2,
            y2: cmd.y2,
            thickness_px: cmd.thickness_px,
            is_active: cmd.is_active,
            gm_notes: cmd.gm_notes,
        }
    }
}

impl From<DeleteWallSegmentCommand>
    for crate::domain::cartography::DeleteWallSegmentCommand
{
    fn from(cmd: DeleteWallSegmentCommand) -> Self {
        Self { id: cmd.id }
    }
}

impl From<ListLightSourcesCommand>
    for crate::domain::cartography::ListLightSourcesCommand
{
    fn from(cmd: ListLightSourcesCommand) -> Self {
        Self { map_id: cmd.map_id }
    }
}

impl From<CreateLightSourceCommand>
    for crate::domain::cartography::CreateLightSourceCommand
{
    fn from(cmd: CreateLightSourceCommand) -> Self {
        Self {
            map_id: cmd.map_id,
            name: cmd.name,
            x: cmd.x,
            y: cmd.y,
            transport_mode: cmd.transport_mode,
            bright_radius_px: cmd.bright_radius_px,
            dim_radius_px: cmd.dim_radius_px,
            color: cmd.color,
            bright_intensity: cmd.bright_intensity,
            dim_intensity: cmd.dim_intensity,
            cone_angle_deg: cmd.cone_angle_deg,
            cone_direction_deg: cmd.cone_direction_deg,
            animation: cmd.animation,
            animation_speed: cmd.animation_speed,
            is_active: cmd.is_active,
            carrier_token_id: cmd.carrier_token_id,
        }
    }
}

impl From<UpdateLightSourceCommand>
    for crate::domain::cartography::UpdateLightSourceCommand
{
    fn from(cmd: UpdateLightSourceCommand) -> Self {
        Self {
            id: cmd.id,
            name: cmd.name,
            x: cmd.x,
            y: cmd.y,
            transport_mode: cmd.transport_mode,
            bright_radius_px: cmd.bright_radius_px,
            dim_radius_px: cmd.dim_radius_px,
            color: cmd.color,
            bright_intensity: cmd.bright_intensity,
            dim_intensity: cmd.dim_intensity,
            cone_angle_deg: cmd.cone_angle_deg,
            cone_direction_deg: cmd.cone_direction_deg,
            animation: cmd.animation,
            animation_speed: cmd.animation_speed,
            is_active: cmd.is_active,
            carrier_token_id: cmd.carrier_token_id,
        }
    }
}

impl From<DeleteLightSourceCommand>
    for crate::domain::cartography::DeleteLightSourceCommand
{
    fn from(cmd: DeleteLightSourceCommand) -> Self {
        Self { id: cmd.id }
    }
}

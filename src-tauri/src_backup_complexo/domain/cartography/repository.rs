// ============================================================================
// DungeonMaster — Trait de Repositório de Cartografia (Passo 17/50)
// Contrato agnostico de framework para persistencia de mapas.
// ============================================================================

use crate::domain::cartography::{
    CreateMapInput, Map, MapSummary, MapAnnotationsDto, MapType,
    UpdateMapScaleConfigInput, UpdatePartyPositionInput, UpdateGridConfigInput,
    UpdateGridFogAndLightingCommand, CreateWallSegmentCommand, UpdateWallSegmentCommand,
    DeleteWallSegmentCommand, ListWallSegmentsCommand, ListWallSegmentsResponse,
    CreateLightSourceCommand, UpdateLightSourceCommand, DeleteLightSourceCommand,
    ListLightSourcesCommand, ListLightSourcesResponse, WallSegment, LightSource,
};
use crate::error::AppError;
use async_trait::async_trait;

/// Contrato de persistencia de mapas (Mapa Mundi, Regionais, Grids Taticos).
#[async_trait]
pub trait MapRepository: Send + Sync {
    /// Busca um mapa pelo ID.
    async fn find_by_id(&self, id: &str) -> Result<Option<Map>, AppError>;

    /// Lista todos os mapas de uma campanha.
    async fn list_by_campaign(&self, campaign_id: &str) -> Result<Vec<MapSummary>, AppError>;

    /// Lista apenas os Mapas Mundi (map_type = WORLD) de uma campanha.
    async fn list_world_maps(&self, campaign_id: &str) -> Result<Vec<MapSummary>, AppError>;

    /// Lista apenas os Grids Táticos (map_type = TACTICAL_GRID) de uma campanha,
    /// incluindo metadados de thumbnail, dimensões, tipo de malha, modo de exploração
    /// e contagem de paredes/luzes configuradas.
    async fn list_tactical_grids(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<MapSummary>, AppError>;

    /// Cria um novo mapa e retorna a entidade persistida.
    async fn create(&self, input: CreateMapInput) -> Result<Map, AppError>;

    /// Faz upload de um Grid Tático (processa imagem via ImageProcessorService,
    /// gera thumbnail e inicializa grid_config_json padrão).
    async fn upload_tactical_grid(
        &self,
        input: crate::domain::cartography::UploadTacticalGridCommand,
    ) -> Result<Map, AppError>;

    /// Atualiza campos de um mapa existente e retorna a entidade atualizada.
    #[allow(clippy::too_many_arguments)]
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
    ) -> Result<Map, AppError>;

    /// Atualiza a calibragem de escala de um mapa.
    async fn update_scale_config(
        &self,
        input: UpdateMapScaleConfigInput,
    ) -> Result<Map, AppError>;

    /// Atualiza a configuração completa do grid tático (malha, escala, exploração, luz).
    async fn update_grid_config(
        &self,
        input: UpdateGridConfigInput,
    ) -> Result<Map, AppError>;

    /// Duplica um grid tático com um novo nome.
    async fn duplicate_tactical_grid(
        &self,
        input: crate::domain::cartography::DuplicateTacticalGridCommand,
    ) -> Result<Map, AppError>;

    /// Atualiza a posição da party no mapa.
    async fn update_party_position(
        &self,
        input: UpdatePartyPositionInput,
    ) -> Result<Map, AppError>;

    /// Exclui um mapa pelo ID.
    async fn delete(&self, id: &str) -> Result<(), AppError>;

    /// Lista os IDs dos mapas usados como referência por outras entidades
    /// (para evitar exclusão de mapas em uso).
    async fn count_references(&self, map_id: &str) -> Result<u32, AppError>;

    /// Salva anotações do mapa (pins, territórios, rotas) de forma atômica.
    async fn save_map_annotations(
        &self,
        map_id: &str,
        annotations: MapAnnotationsDto,
    ) -> Result<Map, AppError>;

    /// Lista apenas os Mapas Regionais (map_type = REGIONAL) de uma campanha,
    /// incluindo metadados de localização vinculada e contagem de pins.
    async fn list_regional_maps(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<MapSummary>, AppError>;

    /// Vincula ou desvincula um mapa de uma localização na tabela `locations`.
    /// Atualiza tanto `maps.linked_location_id` quanto `locations.linked_regional_map_id`
    /// de forma transacional.
    async fn link_map_to_location(
        &self,
        map_id: &str,
        location_id: Option<String>,
    ) -> Result<Map, AppError>;

    /// Atualiza o nome (e possivelmente outros metadados) de um mapa.
    async fn update_map_metadata(
        &self,
        map_id: &str,
        name: String,
    ) -> Result<Map, AppError>;

    /// Atualiza o fog_of_war_json com configuração de névoa, paredes e luzes.
    async fn update_grid_fog_and_lighting(
        &self,
        input: UpdateGridFogAndLightingCommand,
    ) -> Result<Map, AppError>;

    /// Lista todos os segmentos de parede de um grid tático.
    async fn list_wall_segments(
        &self,
        input: ListWallSegmentsCommand,
    ) -> Result<ListWallSegmentsResponse, AppError>;

    /// Cria um novo segmento de parede.
    async fn create_wall_segment(
        &self,
        input: CreateWallSegmentCommand,
    ) -> Result<WallSegment, AppError>;

    /// Atualiza um segmento de parede existente.
    async fn update_wall_segment(
        &self,
        input: UpdateWallSegmentCommand,
    ) -> Result<WallSegment, AppError>;

    /// Exclui um segmento de parede pelo ID.
    async fn delete_wall_segment(
        &self,
        input: DeleteWallSegmentCommand,
    ) -> Result<(), AppError>;

    /// Lista todas as fontes de luz de um grid tático.
    async fn list_light_sources(
        &self,
        input: ListLightSourcesCommand,
    ) -> Result<ListLightSourcesResponse, AppError>;

    /// Cria uma nova fonte de luz.
    async fn create_light_source(
        &self,
        input: CreateLightSourceCommand,
    ) -> Result<LightSource, AppError>;

    /// Atualiza uma fonte de luz existente.
    async fn update_light_source(
        &self,
        input: UpdateLightSourceCommand,
    ) -> Result<LightSource, AppError>;

    /// Exclui uma fonte de luz pelo ID.
    async fn delete_light_source(
        &self,
        input: DeleteLightSourceCommand,
    ) -> Result<(), AppError>;
}

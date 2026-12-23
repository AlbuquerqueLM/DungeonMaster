// ============================================================================
// DungeonMaster — Comandos IPC de Cartografia (Passo 17/50)
// Comandos para o Mapa Mundi e engine de mapas.
// ============================================================================

use crate::app_state::AppState;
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
    SaveMapAnnotationsCommand, SaveMapAnnotationsResponse,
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
use crate::application::cartography::use_cases::{
    CreateMapUseCase, CreateRegionalMapUseCase, DeleteMapUseCase, GetMapUseCase, ListMapsUseCase,
    LinkMapToLocationUseCase, UpdateMapMetadataUseCase, UpdateMapScaleConfigUseCase,
    UpdatePartyPositionUseCase, UploadWorldMapUseCase,
    UploadTacticalGridUseCase, DuplicateTacticalGridUseCase, UpdateGridConfigUseCase,
    ListTacticalGridsUseCase, SaveMapAnnotationsUseCase, ListRegionalMapsUseCase,
    UpdateGridFogAndLightingUseCase,
    ListWallSegmentsUseCase, CreateWallSegmentUseCase, UpdateWallSegmentUseCase,
    DeleteWallSegmentUseCase,
    ListLightSourcesUseCase, CreateLightSourceUseCase, UpdateLightSourceUseCase,
    DeleteLightSourceUseCase,
};
use crate::error::AppError;
use crate::infrastructure::database::map_repository::SqliteMapRepository;
use crate::infrastructure::media::tile_generator::MapTileGenerator;
use tauri::Manager;

/// Comando IPC: lista os mapas de uma campanha (opcionalmente filtrando por tipo).
#[tauri::command]
pub async fn list_maps(
    state: tauri::AppHandle,
    campaign_id: String,
    map_type: Option<String>,
) -> Result<ListMapsResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = ListMapsUseCase::new(repo);
    let mt = map_type.as_deref().and_then(crate::domain::cartography::MapType::from_str);
    use_case.execute(&campaign_id, mt).await
}

/// Comando IPC: obtem um mapa por ID.
#[tauri::command]
pub async fn get_map(state: tauri::AppHandle, id: String) -> Result<GetMapResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = GetMapUseCase::new(repo);
    use_case.execute(&id).await
}

/// Comando IPC: cria um novo mapa.
#[tauri::command]
pub async fn create_map(
    state: tauri::AppHandle,
    input: CreateMapCommand,
) -> Result<CreateMapResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = CreateMapUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: faz upload de um Mapa Mundi (fatia imagem e gera tiles).
#[tauri::command]
pub async fn upload_world_map(
    state: tauri::AppHandle,
    input: UploadWorldMapCommand,
) -> Result<UploadWorldMapResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let tile_generator = MapTileGenerator::new(&app_state.storage.app_data_dir);
    let use_case = UploadWorldMapUseCase::new(repo, tile_generator);
    use_case.execute(input).await
}

/// Comando IPC: atualiza a configuracao de escala de um mapa.
#[tauri::command]
pub async fn update_map_scale_config(
    state: tauri::AppHandle,
    input: UpdateMapScaleConfigCommand,
) -> Result<UpdateMapScaleConfigResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = UpdateMapScaleConfigUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: atualiza a posicao da party no mapa.
#[tauri::command]
pub async fn update_party_position(
    state: tauri::AppHandle,
    input: UpdatePartyPositionCommand,
) -> Result<UpdatePartyPositionResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = UpdatePartyPositionUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: exclui um mapa.
#[tauri::command]
pub async fn delete_map(
    state: tauri::AppHandle,
    input: DeleteMapCommand,
) -> Result<DeleteMapResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = DeleteMapUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: salva anotações do mapa (pins, territórios, rotas).
#[tauri::command]
pub async fn save_map_annotations(
    state: tauri::AppHandle,
    input: SaveMapAnnotationsCommand,
) -> Result<SaveMapAnnotationsResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = SaveMapAnnotationsUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: lista mapas regionais de uma campanha (com metadados de localização vinculada
/// e contagem de pins).
#[tauri::command]
pub async fn list_regional_maps(
    state: tauri::AppHandle,
    campaign_id: String,
) -> Result<ListMapsResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = ListRegionalMapsUseCase::new(repo);
    use_case.execute(&campaign_id).await
}

/// Comando IPC: cria um mapa regional (fatia imagem e gera tiles).
#[tauri::command]
pub async fn create_regional_map(
    state: tauri::AppHandle,
    input: CreateRegionalMapCommand,
) -> Result<CreateRegionalMapResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let tile_generator = MapTileGenerator::new(&app_state.storage.app_data_dir);
    let use_case = CreateRegionalMapUseCase::new(repo, tile_generator);
    use_case.execute(input).await
}

/// Comando IPC: vincula ou desvincula um mapa de uma localização.
#[tauri::command]
pub async fn link_map_to_location(
    state: tauri::AppHandle,
    input: LinkMapToLocationCommand,
) -> Result<LinkMapToLocationResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = LinkMapToLocationUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: atualiza metadados (nome) de um mapa.
#[tauri::command]
pub async fn update_map_metadata(
    state: tauri::AppHandle,
    input: UpdateMapMetadataCommand,
) -> Result<UpdateMapMetadataResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = UpdateMapMetadataUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: atualiza fog_of_war_json com configuracao de nevoa, paredes e luzes.
#[tauri::command]
pub async fn update_grid_fog_and_lighting(
    state: tauri::AppHandle,
    input: UpdateGridFogAndLightingCommand,
) -> Result<UpdateGridFogAndLightingResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = UpdateGridFogAndLightingUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: lista segmentos de parede de um grid tatico.
#[tauri::command]
pub async fn list_wall_segments(
    state: tauri::AppHandle,
    input: ListWallSegmentsCommand,
) -> Result<ListWallSegmentsResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = ListWallSegmentsUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: cria um segmento de parede.
#[tauri::command]
pub async fn create_wall_segment(
    state: tauri::AppHandle,
    input: CreateWallSegmentCommand,
) -> Result<CreateWallSegmentResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = CreateWallSegmentUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: atualiza um segmento de parede.
#[tauri::command]
pub async fn update_wall_segment(
    state: tauri::AppHandle,
    input: UpdateWallSegmentCommand,
) -> Result<UpdateWallSegmentResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = UpdateWallSegmentUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: exclui um segmento de parede.
#[tauri::command]
pub async fn delete_wall_segment(
    state: tauri::AppHandle,
    input: DeleteWallSegmentCommand,
) -> Result<DeleteWallSegmentResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = DeleteWallSegmentUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: lista fontes de luz de um grid tatico.
#[tauri::command]
pub async fn list_light_sources(
    state: tauri::AppHandle,
    input: ListLightSourcesCommand,
) -> Result<ListLightSourcesResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = ListLightSourcesUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: cria uma fonte de luz.
#[tauri::command]
pub async fn create_light_source(
    state: tauri::AppHandle,
    input: CreateLightSourceCommand,
) -> Result<CreateLightSourceResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = CreateLightSourceUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: atualiza uma fonte de luz.
#[tauri::command]
pub async fn update_light_source(
    state: tauri::AppHandle,
    input: UpdateLightSourceCommand,
) -> Result<UpdateLightSourceResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = UpdateLightSourceUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: exclui uma fonte de luz.
#[tauri::command]
pub async fn delete_light_source(
    state: tauri::AppHandle,
    input: DeleteLightSourceCommand,
) -> Result<DeleteLightSourceResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteMapRepository::new(app_state.db.clone());
    let use_case = DeleteLightSourceUseCase::new(repo);
    use_case.execute(input).await
}

// ============================================================================
// DungeonMaster — Comandos IPC de Cartografia (Passo 17/50)
// Comandos para o Mapa Mundi e engine de mapas.
// ============================================================================

use crate::app_state::AppState;
use crate::application::cartography::dto::{
    CreateMapCommand, CreateMapResponse, DeleteMapCommand, DeleteMapResponse,
    GetMapResponse, ListMapsResponse, UpdateMapScaleConfigCommand,
    UpdateMapScaleConfigResponse, UpdatePartyPositionCommand,
    UpdatePartyPositionResponse, UploadWorldMapCommand, UploadWorldMapResponse,
};
use crate::application::cartography::use_cases::{
    CreateMapUseCase, DeleteMapUseCase, GetMapUseCase, ListMapsUseCase,
    UpdateMapScaleConfigUseCase, UpdatePartyPositionUseCase, UploadWorldMapUseCase,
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

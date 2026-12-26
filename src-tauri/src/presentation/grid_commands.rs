// ============================================================================
// DungeonMaster — Comandos IPC de Grids Táticos (Passo 22/50)
// Comandos Tauri para gerenciamento de grids táticos de combate.
// ============================================================================

use crate::app_state::AppState;
use crate::application::cartography::dto::{
    CreateTacticalGridResponse, DeleteMapCommand, DeleteMapResponse, GetMapResponse,
    ListMapsResponse, ListTacticalGridsFilters, ListTacticalGridsResponse,
    UpdateGridConfigCommand, UpdateGridConfigResponse, UploadTacticalGridCommand,
    UploadTacticalGridResponse,
};
use crate::application::cartography::use_cases::{
    CreateMapUseCase, DeleteMapUseCase, GetMapUseCase, ListMapsUseCase,
    ListTacticalGridsUseCase, UploadTacticalGridUseCase, UpdateGridConfigUseCase,
};
use crate::error::AppError;

/// Comando IPC: lista grids táticos de uma campanha (com filtros opcionais).
#[tauri::command]
pub async fn list_tactical_grids(
    state: tauri::State<'_, AppState>,
    campaign_id: String,
    filters: Option<ListTacticalGridsFilters>,
) -> Result<ListTacticalGridsResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::map_repository::SqliteMapRepository::new(
        app_state.db.clone(),
    );
    let use_case = ListTacticalGridsUseCase::new(repo);
    use_case.execute(&campaign_id, filters).await
}

/// Comando IPC: obtém um grid tático pelo ID.
#[tauri::command]
pub async fn get_tactical_grid(
    state: tauri::State<'_, AppState>,
    id: String,
) -> Result<GetMapResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::map_repository::SqliteMapRepository::new(
        app_state.db.clone(),
    );
    let use_case = GetMapUseCase::new(repo);
    use_case.execute(&id).await
}

/// Comando IPC: cria um novo grid tático (vazio, sem imagem).
#[tauri::command]
pub async fn create_tactical_grid(
    state: tauri::State<'_, AppState>,
    input: crate::application::cartography::dto::CreateMapCommand,
) -> Result<CreateTacticalGridResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::map_repository::SqliteMapRepository::new(
        app_state.db.clone(),
    );
    let use_case = CreateMapUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: faz upload de um grid tático (processa imagem e gera tiles).
#[tauri::command]
pub async fn upload_tactical_grid(
    state: tauri::State<'_, AppState>,
    input: UploadTacticalGridCommand,
) -> Result<UploadTacticalGridResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::map_repository::SqliteMapRepository::new(
        app_state.db.clone(),
    );
    let tile_generator =
        crate::infrastructure::media::tile_generator::MapTileGenerator::new(
            &app_state.storage.app_data_dir,
        );
    let use_case = UploadTacticalGridUseCase::new(repo, tile_generator);
    use_case.execute(input).await
}

/// Comando IPC: atualiza a configuração completa do grid tático.
#[tauri::command]
pub async fn update_tactical_grid_config(
    state: tauri::State<'_, AppState>,
    input: UpdateGridConfigCommand,
) -> Result<UpdateGridConfigResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::map_repository::SqliteMapRepository::new(
        app_state.db.clone(),
    );
    let use_case = UpdateGridConfigUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: duplica um grid tático com um novo nome.
#[tauri::command]
pub async fn duplicate_tactical_grid(
    state: tauri::State<'_, AppState>,
    input: crate::application::cartography::dto::DuplicateTacticalGridCommand,
) -> Result<DuplicateTacticalGridResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::map_repository::SqliteMapRepository::new(
        app_state.db.clone(),
    );
    let use_case = crate::application::cartography::use_cases::DuplicateTacticalGridUseCase::new(
        repo,
    );
    use_case.execute(input).await
}

/// Comando IPC: exclui um grid tático.
#[tauri::command]
pub async fn delete_tactical_grid(
    state: tauri::State<'_, AppState>,
    input: DeleteMapCommand,
) -> Result<DeleteMapResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::map_repository::SqliteMapRepository::new(
        app_state.db.clone(),
    );
    let use_case = DeleteMapUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: lista todos os mapas de uma campanha (incluindo grids táticos).
#[tauri::command]
pub async fn list_all_maps(
    state: tauri::State<'_, AppState>,
    campaign_id: String,
) -> Result<ListMapsResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::map_repository::SqliteMapRepository::new(
        app_state.db.clone(),
    );
    let use_case = ListMapsUseCase::new(repo);
    use_case.execute(&campaign_id, None).await
}

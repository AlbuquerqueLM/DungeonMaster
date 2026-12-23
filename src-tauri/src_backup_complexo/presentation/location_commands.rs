// ============================================================================
// DungeonMaster — Comandos IPC de Lugares (Passo 20/50)
// Comandos Tauri para CRUD, árvore hierárquica e hidratação da Wiki de
// Worldbuilding (lugares, NPCs residentes, missões relacionadas, mapa regional).
// ============================================================================

use crate::app_state::AppState;
use crate::application::location::dto::{
    CreateLocationCommand, CreateLocationResponse, DeleteLocationCommand, DeleteLocationResponse,
    GetLocationCommand, GetLocationDetailsCommand, GetLocationDetailsResponse, GetLocationResponse,
    ListLocationsFlatResponse, ListLocationsTreeResponse, UpdateLocationCommand,
    UpdateLocationResponse,
};
use crate::application::location::use_cases::{
    CreateLocationUseCase, DeleteLocationUseCase, GetLocationDetailsUseCase, GetLocationUseCase,
    ListLocationsFlatUseCase, ListLocationsTreeUseCase, UpdateLocationUseCase,
};
use crate::error::AppError;

/// Comando IPC: lista lugares de uma campanha em árvore hierárquica.
#[tauri::command]
pub async fn list_locations_tree(
    state: tauri::State<'_, AppState>,
    campaign_id: String,
) -> Result<ListLocationsTreeResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::location_repository::SqliteLocationRepository::new(
        app_state.db.clone(),
    );
    let use_case = ListLocationsTreeUseCase::new(repo);
    use_case.execute(&campaign_id).await
}

/// Comando IPC: lista lugares de forma plana (para seletores).
#[tauri::command]
pub async fn list_locations_flat(
    state: tauri::State<'_, AppState>,
    campaign_id: String,
) -> Result<ListLocationsFlatResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::location_repository::SqliteLocationRepository::new(
        app_state.db.clone(),
    );
    let use_case = ListLocationsFlatUseCase::new(repo);
    use_case.execute(&campaign_id).await
}

/// Comando IPC: obtém um lugar pelo ID.
#[tauri::command]
pub async fn get_location(
    state: tauri::State<'_, AppState>,
    id: String,
) -> Result<GetLocationResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::location_repository::SqliteLocationRepository::new(
        app_state.db.clone(),
    );
    let use_case = GetLocationUseCase::new(repo);
    use_case.execute(GetLocationCommand { id }).await
}

/// Comando IPC: cria um novo lugar.
#[tauri::command]
pub async fn create_location(
    state: tauri::State<'_, AppState>,
    input: CreateLocationCommand,
) -> Result<CreateLocationResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::location_repository::SqliteLocationRepository::new(
        app_state.db.clone(),
    );
    let use_case = CreateLocationUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: atualiza um lugar existente.
#[tauri::command]
pub async fn update_location(
    state: tauri::State<'_, AppState>,
    input: UpdateLocationCommand,
) -> Result<UpdateLocationResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::location_repository::SqliteLocationRepository::new(
        app_state.db.clone(),
    );
    let use_case = UpdateLocationUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: exclui um lugar.
#[tauri::command]
pub async fn delete_location(
    state: tauri::State<'_, AppState>,
    input: DeleteLocationCommand,
) -> Result<DeleteLocationResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::location_repository::SqliteLocationRepository::new(
        app_state.db.clone(),
    );
    let use_case = DeleteLocationUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: obtém detalhes hidratados de lugar (página da Wiki).
#[tauri::command]
pub async fn get_location_details(
    state: tauri::State<'_, AppState>,
    location_id: String,
) -> Result<GetLocationDetailsResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::location_repository::SqliteLocationRepository::new(
        app_state.db.clone(),
    );
    let use_case = GetLocationDetailsUseCase::new(repo);
    use_case.execute(GetLocationDetailsCommand { location_id }).await
}

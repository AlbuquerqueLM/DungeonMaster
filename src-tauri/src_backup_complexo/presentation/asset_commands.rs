// ============================================================================
// DungeonMaster — Comandos IPC de Ativos de Combate (Passo 24/50)
// Comandos Tauri para CRUD da Biblioteca de Ativos de Combate.
// ============================================================================

use crate::app_state::AppState;
use crate::application::combat_asset::dto::{
    BatchImportCombatAssetsCommand, BatchImportCombatAssetsResponse,
    CreateCombatAssetCommand, CreateCombatAssetResponse, DeleteCombatAssetCommand,
    DeleteCombatAssetResponse, GetCombatAssetCommand, GetCombatAssetResponse,
    ListCombatAssetsFilters, ListCombatAssetsResponse, UpdateCombatAssetCommand,
    UpdateCombatAssetResponse,
};
use crate::application::combat_asset::use_cases::{
    BatchImportCombatAssetsUseCase, CreateCombatAssetUseCase, DeleteCombatAssetUseCase,
    GetCombatAssetUseCase, ListCombatAssetsUseCase, UpdateCombatAssetUseCase,
};
use crate::error::AppError;

/// Comando IPC: lista ativos de combate de uma campanha (com filtros opcionais).
#[tauri::command]
pub async fn list_combat_assets(
    state: tauri::State<'_, AppState>,
    campaign_id: String,
    filters: Option<ListCombatAssetsFilters>,
) -> Result<ListCombatAssetsResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::combat_asset_repository::SqliteCombatAssetRepository::new(
        app_state.db.clone(),
    );
    let use_case = ListCombatAssetsUseCase::new(repo);
    use_case.execute(&campaign_id, filters).await
}

/// Comando IPC: obtém um ativo de combate pelo ID.
#[tauri::command]
pub async fn get_combat_asset(
    state: tauri::State<'_, AppState>,
    id: String,
) -> Result<GetCombatAssetResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::combat_asset_repository::SqliteCombatAssetRepository::new(
        app_state.db.clone(),
    );
    let use_case = GetCombatAssetUseCase::new(repo);
    use_case.execute(GetCombatAssetCommand { id }).await
}

/// Comando IPC: cria um novo ativo de combate.
#[tauri::command]
pub async fn create_combat_asset(
    state: tauri::State<'_, AppState>,
    input: CreateCombatAssetCommand,
) -> Result<CreateCombatAssetResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::combat_asset_repository::SqliteCombatAssetRepository::new(
        app_state.db.clone(),
    );
    let use_case = CreateCombatAssetUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: atualiza um ativo de combate existente.
#[tauri::command]
pub async fn update_combat_asset(
    state: tauri::State<'_, AppState>,
    input: UpdateCombatAssetCommand,
) -> Result<UpdateCombatAssetResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::combat_asset_repository::SqliteCombatAssetRepository::new(
        app_state.db.clone(),
    );
    let use_case = UpdateCombatAssetUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: exclui um ativo de combate.
#[tauri::command]
pub async fn delete_combat_asset(
    state: tauri::State<'_, AppState>,
    input: DeleteCombatAssetCommand,
) -> Result<DeleteCombatAssetResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::combat_asset_repository::SqliteCombatAssetRepository::new(
        app_state.db.clone(),
    );
    let use_case = DeleteCombatAssetUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: importa múltiplos ativos de combate em lote.
#[tauri::command]
pub async fn batch_import_combat_assets(
    state: tauri::State<'_, AppState>,
    input: BatchImportCombatAssetsCommand,
) -> Result<BatchImportCombatAssetsResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::combat_asset_repository::SqliteCombatAssetRepository::new(
        app_state.db.clone(),
    );
    let media_processor = app_state.media_processor.clone();
    let use_case = crate::application::combat_asset::use_cases::BatchImportCombatAssetsUseCase::new(
        repo,
        media_processor,
    );
    use_case.execute(input).await
}

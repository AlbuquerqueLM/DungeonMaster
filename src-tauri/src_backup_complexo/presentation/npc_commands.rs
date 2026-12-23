// ============================================================================
// DungeonMaster — Comandos IPC de NPCs (Passo 21/50)
// Comandos Tauri para CRUD, catálogo e dossiê de NPCs com Q&A de diálogos.
// ============================================================================

use crate::app_state::AppState;
use crate::application::npc::dto::{
    CreateNpcCommand, CreateNpcResponse, DeleteNpcCommand, DeleteNpcResponse,
    GetNpcCommand, GetNpcDetailsCommand, GetNpcDetailsResponse, GetNpcResponse,
    GetNpcStatBlockTemplateCommand, GetNpcStatBlockTemplateResponse,
    ListNpcsFilters, ListNpcsResponse, SpawnNpcIntoActiveBattleCommand,
    SpawnNpcIntoActiveBattleResponse, UpdateNpcCommand, UpdateNpcResponse,
};
use crate::application::npc::use_cases::{
    CreateNpcUseCase, DeleteNpcUseCase, GetNpcDetailsUseCase, GetNpcUseCase,
    GetNpcStatBlockTemplateUseCase, ListNpcsUseCase, SpawnNpcIntoActiveBattleUseCase,
    UpdateNpcUseCase,
};
use crate::error::AppError;

/// Comando IPC: lista NPCs de uma campanha (com filtros opcionais).
#[tauri::command]
pub async fn list_npcs(
    state: tauri::State<'_, AppState>,
    campaign_id: String,
    filters: Option<ListNpcsFilters>,
) -> Result<ListNpcsResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::npc_repository::SqliteNpcRepository::new(
        app_state.db.clone(),
    );
    let use_case = ListNpcsUseCase::new(repo);
    use_case.execute(&campaign_id, filters).await
}

/// Comando IPC: obtém um NPC pelo ID.
#[tauri::command]
pub async fn get_npc(
    state: tauri::State<'_, AppState>,
    id: String,
) -> Result<GetNpcResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::npc_repository::SqliteNpcRepository::new(
        app_state.db.clone(),
    );
    let use_case = GetNpcUseCase::new(repo);
    use_case.execute(GetNpcCommand { id }).await
}

/// Comando IPC: cria um novo NPC.
#[tauri::command]
pub async fn create_npc(
    state: tauri::State<'_, AppState>,
    input: CreateNpcCommand,
) -> Result<CreateNpcResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::npc_repository::SqliteNpcRepository::new(
        app_state.db.clone(),
    );
    let use_case = CreateNpcUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: atualiza um NPC existente.
#[tauri::command]
pub async fn update_npc(
    state: tauri::State<'_, AppState>,
    input: UpdateNpcCommand,
) -> Result<UpdateNpcResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::npc_repository::SqliteNpcRepository::new(
        app_state.db.clone(),
    );
    let use_case = UpdateNpcUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: exclui um NPC.
#[tauri::command]
pub async fn delete_npc(
    state: tauri::State<'_, AppState>,
    input: DeleteNpcCommand,
) -> Result<DeleteNpcResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::npc_repository::SqliteNpcRepository::new(
        app_state.db.clone(),
    );
    let use_case = DeleteNpcUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: obtém detalhes hidratados do NPC (dossiê de interpretação).
#[tauri::command]
pub async fn get_npc_details(
    state: tauri::State<'_, AppState>,
    npc_id: String,
) -> Result<GetNpcDetailsResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::npc_repository::SqliteNpcRepository::new(
        app_state.db.clone(),
    );
    let use_case = GetNpcDetailsUseCase::new(repo);
    use_case.execute(GetNpcDetailsCommand { npc_id }).await
}

/// Comando IPC: obtém o stat block compacto de um NPC.
#[tauri::command]
pub async fn get_npc_stat_block_template(
    state: tauri::State<'_, AppState>,
    npc_id: String,
) -> Result<GetNpcStatBlockTemplateResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::npc_repository::SqliteNpcRepository::new(
        app_state.db.clone(),
    );
    let use_case = GetNpcStatBlockTemplateUseCase::new(repo);
    use_case.execute(GetNpcStatBlockTemplateCommand { npc_id }).await
}

/// Comando IPC: instancia um ou mais exemplares de um NPC na batalha ativa.
#[tauri::command]
pub async fn spawn_npc_into_active_battle(
    state: tauri::State<'_, AppState>,
    input: SpawnNpcIntoActiveBattleCommand,
) -> Result<SpawnNpcIntoActiveBattleResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::npc_repository::SqliteNpcRepository::new(
        app_state.db.clone(),
    );
    let use_case = SpawnNpcIntoActiveBattleUseCase::new(repo);
    use_case.execute(input).await
}

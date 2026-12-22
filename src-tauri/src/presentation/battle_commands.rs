// ============================================================================
// DungeonMaster — Comandos IPC de Batalha (Passo 26/50)
// Comandos para o estado sincronizado da batalha ativa e movimentacao de tokens.
// ============================================================================

use crate::app_state::AppState;
use crate::application::combat::dto::{
    AddCombatantResponse, AddCombatantToActiveBattleCommand,
    GetActiveBattleStateCommand, GetActiveBattleStateResponse,
    MoveCombatantTokenCommand, MoveCombatantTokenResponse,
    RemoveCombatantFromBattleCommand, RemoveCombatantResponse,
    ToggleBattleDoorCommand, ToggleBattleDoorResponse,
};
use crate::application::combat::use_cases::{
    AddCombatantToActiveBattleUseCase, GetActiveBattleStateUseCase,
    MoveCombatantTokenUseCase, RemoveCombatantFromBattleUseCase,
    ToggleBattleDoorUseCase,
};
use crate::error::AppError;
use crate::infrastructure::database::combat_repository::SqliteCombatRepository;
use tauri::Manager;

/// Comando IPC: obtem o estado completo da batalha ativa da campanha.
#[tauri::command]
pub async fn get_active_battle_state(
    state: tauri::AppHandle,
    campaign_id: String,
) -> Result<GetActiveBattleStateResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = GetActiveBattleStateUseCase::new(repo);
    use_case.execute(GetActiveBattleStateCommand { campaign_id }).await
}

/// Comando IPC: move um token de combatente no grid tático.
#[tauri::command]
pub async fn move_combatant_token(
    state: tauri::AppHandle,
    input: MoveCombatantTokenCommand,
) -> Result<MoveCombatantTokenResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = MoveCombatantTokenUseCase::new(repo);

    let response = use_case.execute(input.clone()).await?;

    // Emite evento Tauri para sincronizacao futura com Visao do Espectador e Modo Live.
    let _ = state.emit(
        "battle:token_moved",
        serde_json::json!({
            "battle_id": input.battle_id,
            "combatant_id": input.combatant_id,
            "grid_x": response.grid_x,
            "grid_y": response.grid_y,
        }),
    );

    Ok(response)
}

/// Comando IPC: alterna o estado de uma porta interativa.
#[tauri::command]
pub async fn toggle_battle_door(
    state: tauri::AppHandle,
    input: ToggleBattleDoorCommand,
) -> Result<ToggleBattleDoorResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = ToggleBattleDoorUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: adiciona um combatente à batalha ativa.
#[tauri::command]
pub async fn add_combatant_to_active_battle(
    state: tauri::AppHandle,
    input: AddCombatantToActiveBattleCommand,
) -> Result<AddCombatantResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = AddCombatantToActiveBattleUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: remove um combatente da batalha.
#[tauri::command]
pub async fn remove_combatant_from_battle(
    state: tauri::AppHandle,
    input: RemoveCombatantFromBattleCommand,
) -> Result<RemoveCombatantResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = RemoveCombatantFromBattleUseCase::new(repo);
    use_case.execute(input).await
}

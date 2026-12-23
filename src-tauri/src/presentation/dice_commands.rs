// ============================================================================
// DungeonMaster — Comandos IPC de Dados (Passo 40/50)
// Comandos para rolagem de dados com avaliação polimórfica por sistema de RPG
// e difusão opcional para clientes Live.
// ============================================================================

use crate::app_state::AppState;
use crate::application::dice::dto::{
    RollDiceCommandDto, RollDiceResponseDto,
    GetDiceHistoryCommandDto, GetDiceHistoryResponseDto,
};
use crate::application::dice::use_cases::{
    RollDiceUseCase, GetDiceHistoryUseCase,
};
use crate::error::AppError;
use crate::infrastructure::dice::dice_repository::DiceRepositoryImpl;
use tauri::Manager;

/// Comando IPC: rolar dados com avaliação polimórfica por sistema de RPG.
#[tauri::command]
pub async fn roll_dice(
    state: tauri::AppHandle,
    input: RollDiceCommandDto,
) -> Result<RollDiceResponseDto, AppError> {
    let app_state = state.state::<AppState>();
    let repo = DiceRepositoryImpl::new();
    let use_case = RollDiceUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: obter histórico de rolagens da sessão.
#[tauri::command]
pub async fn get_dice_history(
    state: tauri::AppHandle,
    input: GetDiceHistoryCommandDto,
) -> Result<GetDiceHistoryResponseDto, AppError> {
    let app_state = state.state::<AppState>();
    let repo = DiceRepositoryImpl::new();
    let use_case = GetDiceHistoryUseCase::new(repo);
    use_case.execute(input).await
}

/// Re-exporta os tipos de resposta para uso em main.rs.
pub use crate::application::dice::dto::{
    RollDiceResponseDto, GetDiceHistoryResponseDto,
};
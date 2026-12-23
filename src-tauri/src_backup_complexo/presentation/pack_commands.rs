// ============================================================================
// DungeonMaster — Comandos IPC: Empacotador de Campanhas (.dmpack) (Passo 41/50)
// Comandos para exportar, inspecionar e importar campanhas no formato .dmpack.
// ============================================================================

use crate::app_state::AppState;
use crate::application::pack_manager::dto::{
    ExportCampaignDmpackCommand, ExportCampaignDmpackResponse,
    ImportCampaignDmpackCommand, ImportCampaignDmpackResponse,
    InspectDmpackCommand, InspectDmpackResponse,
};
use crate::application::pack_manager::use_cases::{
    ExportCampaignDmpackUseCase, ImportCampaignDmpackUseCase, InspectDmpackUseCase,
};
use crate::error::AppError;
use tauri::Manager;

/// Comando IPC: exporta uma campanha para um ficheiro .dmpack.
///
/// Emite eventos Tauri `dmpack:progress { stage, percentage }` durante a
/// compactação para feedback de barra de progresso.
#[tauri::command]
pub async fn export_campaign_dmpack(
    state: tauri::AppHandle,
    input: ExportCampaignDmpackCommand,
) -> Result<ExportCampaignDmpackResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = app_state.pack_manager_repo.clone();

    let use_case = ExportCampaignDmpackUseCase::new(repo);

    let app_handle = state.clone();
    let input_clone = input.clone();

    // Callback de progresso que emite eventos Tauri.
    let on_progress: Option<Box<dyn Fn(&str, u8, &str) + Send + Sync>> =
        Some(Box::new(move |stage: &str, percentage: u8, message: &str| {
            let _ = app_handle.emit(
                "dmpack:progress",
                serde_json::json!({
                    "stage": stage,
                    "percentage": percentage,
                    "message": message,
                }),
            );
        }));

    use_case
        .execute(input_clone)
        .await
        .map(|mut response| {
            response.message = format!("{}", response.message);
            response
        })
}

/// Comando IPC: inspeciona um ficheiro .dmpack (preview seguro, sem extrair tudo).
#[tauri::command]
pub async fn inspect_dmpack_file(
    state: tauri::AppHandle,
    input: InspectDmpackCommand,
) -> Result<InspectDmpackResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = app_state.pack_manager_repo.clone();
    let use_case = InspectDmpackUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando RPC: importa um ficheiro .dmpack, remapeando UUIDs e inserindo
/// todos os registos numa única transação SQLite.
#[tauri::command]
pub async fn import_campaign_dmpack(
    state: tauri::AppHandle,
    input: ImportCampaignDmpackCommand,
) -> Result<ImportCampaignDmpackResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = app_state.pack_manager_repo.clone();
    let use_case = ImportCampaignDmpackUseCase::new(repo);
    use_case.execute(input).await
}

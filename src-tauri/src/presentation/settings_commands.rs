// ============================================================================
// DungeonMaster — Comandos IPC de Configurações (Passo 39/50)
// Comandos para aplicar, obter e gerenciar configurações globais da aplicação,
// incluindo limpeza de mídia órfã e abertura da pasta de dados.
// ============================================================================

use crate::app_state::AppState;
use crate::application::settings::dto::{
    ApplySettingsCommandDto, ApplySettingsResponseDto, GetSettingsCommandDto,
    GetSettingsResponseDto, OpenDataFolderCommandDto, OpenDataFolderResponseDto,
    ScanOrphanMediaCommandDto, ScanOrphanMediaResponseDto,
};
use crate::application::settings::use_cases::{
    ApplySettingsUseCase, GetSettingsUseCase, OpenDataFolderUseCase, ScanOrphanMediaUseCase,
};
use crate::error::AppError;
use crate::infrastructure::settings::SettingsRepository;
use crate::infrastructure::storage::StorageManager;
use std::sync::Arc;
use tauri::Manager;

/// Comando IPC: aplica configurações globais da aplicação.
#[tauri::command]
pub async fn apply_settings(
    state: tauri::AppHandle,
    input: ApplySettingsCommandDto,
) -> Result<ApplySettingsResponseDto, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SettingsRepository::new(app_state.storage.clone().into());
    let use_case = ApplySettingsUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: obtém configurações atuais da aplicação.
#[tauri::command]
pub async fn get_settings(
    state: tauri::AppHandle,
    _input: GetSettingsCommandDto,
) -> Result<GetSettingsResponseDto, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SettingsRepository::new(app_state.storage.clone().into());
    let use_case = GetSettingsUseCase::new(repo);
    use_case.execute(GetSettingsCommandDto {}).await
}

/// Comando IPC: abre a pasta de dados do aplicativo no explorador de arquivos.
#[tauri::command]
pub async fn open_data_folder_settings(
    state: tauri::AppHandle,
    _input: OpenDataFolderCommandDto,
) -> Result<OpenDataFolderResponseDto, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SettingsRepository::new(app_state.storage.clone().into());
    let use_case = OpenDataFolderUseCase::new(repo);
    use_case.execute(OpenDataFolderCommandDto {}).await
}

/// Comando IPC: escaneia e/ou remove arquivos de mídia órfãos.
#[tauri::command]
pub async fn scan_and_clean_orphan_media(
    state: tauri::AppHandle,
    input: ScanOrphanMediaCommandDto,
) -> Result<ScanOrphanMediaResponseDto, AppError> {
    let app_state = state.state::<AppState>();
    let use_case = ScanOrphanMediaUseCase::new(
        app_state.storage.clone().into(),
        app_state.db.clone().into(),
    );
    use_case.execute(input).await
}

/// Re-exporta os tipos de resposta para uso em main.rs.
pub use crate::application::settings::dto::{
    ApplySettingsResponseDto, GetSettingsResponseDto, OpenDataFolderResponseDto,
    ScanOrphanMediaResponseDto,
};
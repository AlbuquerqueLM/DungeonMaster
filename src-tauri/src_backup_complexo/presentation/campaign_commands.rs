use crate::app_state::AppState;
use crate::application::campaign::dto::*;
use crate::application::dashboard::dto::{
    DashboardSummaryDto, SaveScratchpadCommand, SaveScratchpadResponse,
    SaveSessionChecklistCommand,
};
use crate::application::dashboard::use_cases::{
    SaveScratchpadUseCase, SaveSessionChecklistUseCase,
};
use crate::error::AppError;
use crate::infrastructure::media::processor::ImageProcessorService;

/// Comando IPC: cria uma nova campanha.
#[tauri::command]
pub async fn create_campaign(
    state: tauri::State<'_, AppState>,
    input: CreateCampaignCommand,
) -> Result<CreateCampaignResponse, AppError> {
    let app_state = state.inner();
    let media_processor = ImageProcessorService::new(&app_state.storage.app_data_dir);
    let use_case = crate::application::campaign::use_cases::CreateCampaignUseCase::new(
        app_state.campaign_repo.clone(),
        media_processor,
    );
    use_case.execute(input).await
}

/// Comando IPC: lista todas as campanhas.
#[tauri::command]
pub async fn list_campaigns(
    state: tauri::State<'_, AppState>,
) -> Result<ListCampaignsResponse, AppError> {
    let app_state = state.inner();
    let use_case =
        crate::application::campaign::use_cases::ListCampaignsUseCase::new(
            app_state.campaign_repo.clone(),
        );
    use_case.execute().await
}

/// Comando IPC: obtém uma campanha por ID.
#[tauri::command]
pub async fn get_campaign_by_id(
    state: tauri::State<'_, AppState>,
    campaign_id: String,
) -> Result<GetCampaignResponse, AppError> {
    let app_state = state.inner();
    let use_case =
        crate::application::campaign::use_cases::GetCampaignUseCase::new(
            app_state.campaign_repo.clone(),
        );
    use_case.execute(&campaign_id).await
}

/// Comando IPC: atualiza uma campanha.
#[tauri::command]
pub async fn update_campaign(
    state: tauri::State<'_, AppState>,
    id: String,
    input: UpdateCampaignCommand,
) -> Result<CreateCampaignResponse, AppError> {
    let app_state = state.inner();
    let media_processor = ImageProcessorService::new(&app_state.storage.app_data_dir);
    let use_case =
        crate::application::campaign::use_cases::UpdateCampaignUseCase::new(
            app_state.campaign_repo.clone(),
            media_processor,
        );
    use_case.execute(&id, input).await
}

/// Comando IPC: exclui uma campanha.
#[tauri::command]
pub async fn delete_campaign(
    state: tauri::State<'_, AppState>,
    input: DeleteCampaignCommand,
) -> Result<(), AppError> {
    let app_state = state.inner();
    let media_processor = ImageProcessorService::new(&app_state.storage.app_data_dir);
    let use_case =
        crate::application::campaign::use_cases::DeleteCampaignUseCase::new(
            app_state.campaign_repo.clone(),
            media_processor,
        );
    use_case.execute(&input.id, &input.confirmation_name).await
}

/// Comando IPC: atualiza o timestamp de último acesso da campanha.
#[tauri::command]
pub async fn touch_campaign_access(
    state: tauri::State<'_, AppState>,
    id: String,
) -> Result<(), AppError> {
    let app_state = state.inner();
    let use_case =
        crate::application::campaign::use_cases::TouchCampaignAccessUseCase::new(
            app_state.campaign_repo.clone(),
        );
    use_case.execute(&id).await
}

/// Comando IPC: retorna telemetria da campanha (dashboard).
#[tauri::command]
pub async fn get_campaign_dashboard(
    state: tauri::State<'_, AppState>,
    campaign_id: String,
) -> Result<DashboardSummaryDto, AppError> {
    let app_state = state.inner();
    let use_case = crate::application::dashboard::use_cases::GetDashboardUseCase::new(
        app_state.campaign_repo.clone(),
    );
    use_case.execute(&campaign_id).await
}

/// Comando IPC: salva scratchpad (anotações do mestre).
#[tauri::command]
pub async fn save_campaign_scratchpad(
    _state: tauri::State<'_, AppState>,
    input: SaveScratchpadCommand,
) -> Result<SaveScratchpadResponse, AppError> {
    let use_case = SaveScratchpadUseCase::new();
    use_case.execute(input).await
}

/// Comando IPC: salva checklist de sessão.
#[tauri::command]
pub async fn save_session_checklist(
    _state: tauri::State<'_, AppState>,
    input: SaveSessionChecklistCommand,
) -> Result<SaveScratchpadResponse, AppError> {
    let use_case = SaveSessionChecklistUseCase::new();
    use_case.execute(input).await
}

use crate::app_state::AppState;
use crate::application::campaign::dto::*;
use crate::error::AppError;
use crate::infrastructure::media::processor::ImageProcessorService;

/// Comando IPC: cria uma nova campanha.
#[tauri::command]
pub async fn create_campaign(
    state: tauri::State<'_, AppState>,
    input: CreateCampaignCommand,
) -> Result<CreateCampaignResponse, AppError> {
    let media_processor = ImageProcessorService::new(&state.storage.app_data_dir);
    let use_case = crate::application::campaign::use_cases::CreateCampaignUseCase::new(
        state.campaign_repo.clone(),
        media_processor,
    );
    use_case.execute(input).await
}

/// Comando IPC: lista todas as campanhas.
#[tauri::command]
pub async fn list_campaigns(
    state: tauri::State<'_, AppState>,
) -> Result<ListCampaignsResponse, AppError> {
    let use_case =
        crate::application::campaign::use_cases::ListCampaignsUseCase::new(
            state.campaign_repo.clone(),
        );
    use_case.execute().await
}

/// Comando IPC: obtém uma campanha por ID.
#[tauri::command]
pub async fn get_campaign_by_id(
    state: tauri::State<'_, AppState>,
    id: String,
) -> Result<GetCampaignResponse, AppError> {
    let use_case =
        crate::application::campaign::use_cases::GetCampaignUseCase::new(
            state.campaign_repo.clone(),
        );
    use_case.execute(&id).await
}

/// Comando IPC: atualiza uma campanha.
#[tauri::command]
pub async fn update_campaign(
    state: tauri::State<'_, AppState>,
    id: String,
    input: UpdateCampaignCommand,
) -> Result<CreateCampaignResponse, AppError> {
    let media_processor = ImageProcessorService::new(&state.storage.app_data_dir);
    let use_case =
        crate::application::campaign::use_cases::UpdateCampaignUseCase::new(
            state.campaign_repo.clone(),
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
    let media_processor = ImageProcessorService::new(&state.storage.app_data_dir);
    let use_case =
        crate::application::campaign::use_cases::DeleteCampaignUseCase::new(
            state.campaign_repo.clone(),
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
    let use_case =
        crate::application::campaign::use_cases::TouchCampaignAccessUseCase::new(
            state.campaign_repo.clone(),
        );
    use_case.execute(&id).await
}

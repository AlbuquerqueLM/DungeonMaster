use crate::app_state::AppState;
use crate::application::narration::dto::*;
use crate::application::narration::use_cases::{
    CreateNarrationCanvasUseCase, DeleteNarrationCanvasUseCase,
    GetNarrationCanvasUseCase, HydrateCanvasEntitiesUseCase,
    ListNarrationCanvasesUseCase, RenameNarrationCanvasUseCase,
    SaveNarrationCanvasStateUseCase,
};
use crate::error::AppError;

/// Comando IPC: lista todos os canvases de narração de uma campanha.
#[tauri::command]
pub async fn list_narration_canvases(
    state: tauri::State<'_, AppState>,
    campaign_id: String,
) -> Result<ListNarrationCanvasesResponse, AppError> {
    let app_state = state.inner();
    let use_case = ListNarrationCanvasesUseCase::new(app_state.narration_repo.clone());
    use_case.execute(&campaign_id).await
}

/// Comando IPC: cria um novo canvas de narração.
#[tauri::command]
pub async fn create_narration_canvas(
    state: tauri::State<'_, AppState>,
    input: CreateNarrationCanvasCommand,
) -> Result<CreateNarrationCanvasResponse, AppError> {
    let app_state = state.inner();
    let use_case = CreateNarrationCanvasUseCase::new(app_state.narration_repo.clone());
    use_case.execute(input).await
}

/// Comando IPC: obtém um canvas de narração por ID.
#[tauri::command]
pub async fn get_narration_canvas(
    state: tauri::State<'_, AppState>,
    canvas_id: String,
) -> Result<GetNarrationCanvasResponse, AppError> {
    let app_state = state.inner();
    let use_case = GetNarrationCanvasUseCase::new(app_state.narration_repo.clone());
    use_case.execute(&canvas_id).await
}

/// Comando IPC: salva o estado completo do canvas (snapshot do grafo).
#[tauri::command]
pub async fn save_narration_canvas_state(
    state: tauri::State<'_, AppState>,
    input: SaveNarrationCanvasStateCommand,
) -> Result<SaveNarrationCanvasStateResponse, AppError> {
    let app_state = state.inner();
    let use_case = SaveNarrationCanvasStateUseCase::new(app_state.narration_repo.clone());
    use_case.execute(input).await
}

/// Comando IPC: renomeia um canvas de narração existente.
#[tauri::command]
pub async fn rename_narration_canvas(
    state: tauri::State<'_, AppState>,
    canvas_id: String,
    input: UpdateNarrationCanvasCommand,
) -> Result<CreateNarrationCanvasResponse, AppError> {
    let app_state = state.inner();
    let use_case = RenameNarrationCanvasUseCase::new(app_state.narration_repo.clone());
    use_case.execute(&canvas_id, input).await
}

/// Comando IPC: exclui um canvas de narração.
#[tauri::command]
pub async fn delete_narration_canvas(
    state: tauri::State<'_, AppState>,
    input: DeleteNarrationCanvasCommand,
) -> Result<(), AppError> {
    let app_state = state.inner();
    let use_case = DeleteNarrationCanvasUseCase::new(app_state.narration_repo.clone());
    use_case.execute(&input.id).await
}

/// Comando IPC: hidrata em lote entidades vinculadas a um canvas.
///
/// Recebe uma lista de referências (tipo + ID) e retorna um mapa com os
/// dados vivos de cada entidade, incluindo status de exclusão.
#[tauri::command]
pub async fn hydrate_canvas_entities(
    state: tauri::State<'_, AppState>,
    input: HydrateCanvasEntitiesCommand,
) -> Result<HydrateCanvasEntitiesResponse, AppError> {
    let app_state = state.inner();
    let use_case = HydrateCanvasEntitiesUseCase::new(app_state.db.clone());
    use_case.execute(&input.campaign_id, &input.refs).await
}

// ============================================================================
// DungeonMaster — Comandos IPC de Missões (Quests) (Passo 13/50)
// Comandos Tauri para CRUD, movimento/reordenação e criação relâmpago de quests.
// ============================================================================

use crate::app_state::AppState;
use crate::application::quest::dto::{
    CreateQuestCommand, CreateQuestResponse, DeleteQuestCommand, GetQuestResponse,
    ListQuestsFilters, ListQuestsResponse, MoveReorderQuestCommand,
    MoveReorderQuestResponse, QuickCreateQuestCommand, QuickCreateQuestResponse,
    QuestDetailResponse, ResolveQuestOutcomeCommand, ResolveQuestOutcomeResponse,
    UpdateQuestCommand, UpdateQuestDetailsCommand, UpdateQuestDetailsResponse,
};
use crate::application::quest::use_cases::{
    CreateQuestUseCase, DeleteQuestUseCase, GetQuestDetailsUseCase, GetQuestUseCase,
    ListQuestsUseCase, MoveReorderQuestUseCase, QuickCreateQuestUseCase,
    ResolveQuestOutcomeUseCase, UpdateQuestDetailsUseCase, UpdateQuestUseCase,
};
use crate::error::AppError;

/// Comando IPC: lista todas as missões de uma campanha (ordenadas por sort_order).
#[tauri::command]
pub async fn list_quests(
    state: tauri::State<'_, AppState>,
    campaign_id: String,
    filters: Option<ListQuestsFilters>,
) -> Result<ListQuestsResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::quest_repository::SqliteQuestRepository::new(
        app_state.db.clone(),
    );
    let use_case = ListQuestsUseCase::new(repo);

    let mut response = use_case.execute(&campaign_id).await?;

    // Aplica filtros no frontend-friendly (o banco já ordena; filtros adicionais aqui).
    if let Some(f) = filters {
        if let Some(statuses) = &f.status {
            let statuses: Vec<&str> = statuses.iter().map(|s| s.as_str()).collect();
            response
                .quests
                .retain(|q| statuses.contains(&q.status.as_str()));
        }
        if let Some(priorities) = &f.priority {
            let priorities: Vec<&str> = priorities.iter().map(|s| s.as_str()).collect();
            response
                .quests
                .retain(|q| priorities.contains(&q.priority.as_str()));
        }
        if let Some(difficulties) = &f.difficulty {
            let difficulties: Vec<&str> = difficulties.iter().map(|s| s.as_str()).collect();
            response
                .quests
                .retain(|q| difficulties.contains(&q.difficulty.as_str()));
        }
        if let Some(query) = &f.query {
            let q = query.to_lowercase();
            response.quests.retain(|quest| {
                quest.title.to_lowercase().contains(&q)
            });
        }
        if let Some(include_archived) = f.include_archived {
            if !include_archived {
                response
                    .quests
                    .retain(|q| q.status != "ARCHIVED");
            }
        }
    }

    Ok(response)
}

/// Comando IPC: obtém uma missão por ID.
#[tauri::command]
pub async fn get_quest(
    state: tauri::State<'_, AppState>,
    id: String,
) -> Result<GetQuestResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::quest_repository::SqliteQuestRepository::new(
        app_state.db.clone(),
    );
    let use_case = GetQuestUseCase::new(repo);
    use_case.execute(&id).await
}

/// Comando IPC: cria uma nova missão.
#[tauri::command]
pub async fn create_quest(
    state: tauri::State<'_, AppState>,
    input: CreateQuestCommand,
) -> Result<CreateQuestResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::quest_repository::SqliteQuestRepository::new(
        app_state.db.clone(),
    );
    let use_case = CreateQuestUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: atualiza uma missão existente.
#[tauri::command]
pub async fn update_quest(
    state: tauri::State<'_, AppState>,
    input: UpdateQuestCommand,
) -> Result<GetQuestResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::quest_repository::SqliteQuestRepository::new(
        app_state.db.clone(),
    );
    let use_case = UpdateQuestUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: move e reordena uma missão (drag-and-drop entre colunas).
#[tauri::command]
pub async fn move_and_reorder_quest(
    state: tauri::State<'_, AppState>,
    input: MoveReorderQuestCommand,
) -> Result<MoveReorderQuestResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::quest_repository::SqliteQuestRepository::new(
        app_state.db.clone(),
    );
    let use_case = MoveReorderQuestUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: criação relâmpago inline (rodape da coluna do Kanban).
#[tauri::command]
pub async fn quick_create_quest(
    state: tauri::State<'_, AppState>,
    input: QuickCreateQuestCommand,
) -> Result<QuickCreateQuestResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::quest_repository::SqliteQuestRepository::new(
        app_state.db.clone(),
    );
    let use_case = QuickCreateQuestUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: exclui uma missão.
#[tauri::command]
pub async fn delete_quest(
    state: tauri::State<'_, AppState>,
    input: DeleteQuestCommand,
) -> Result<(), AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::quest_repository::SqliteQuestRepository::new(
        app_state.db.clone(),
    );
    let use_case = DeleteQuestUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: obtém missão detalhada (hidratada com entidades vinculadas e histórico).
#[tauri::command]
pub async fn get_quest_details(
    state: tauri::State<'_, AppState>,
    id: String,
) -> Result<QuestDetailResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::quest_repository::SqliteQuestRepository::new(
        app_state.db.clone(),
    );
    let use_case = GetQuestDetailsUseCase::new(repo);
    use_case.execute(&id).await
}

/// Comando IPC: atualiza detalhes granulares da missão.
#[tauri::command]
pub async fn update_quest_details(
    state: tauri::State<'_, AppState>,
    input: UpdateQuestDetailsCommand,
) -> Result<UpdateQuestDetailsResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::quest_repository::SqliteQuestRepository::new(
        app_state.db.clone(),
    );
    let use_case = UpdateQuestDetailsUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: resolve o desfecho de uma missão (encerramento).
#[tauri::command]
pub async fn resolve_quest_outcome(
    state: tauri::State<'_, AppState>,
    input: ResolveQuestOutcomeCommand,
) -> Result<ResolveQuestOutcomeResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::quest_repository::SqliteQuestRepository::new(
        app_state.db.clone(),
    );
    let use_case = ResolveQuestOutcomeUseCase::new(repo);
    use_case.execute(input).await
}

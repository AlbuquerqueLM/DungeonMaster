// ============================================================================
// DungeonMaster Ã¢â‚¬â€ Comandos IPC de Batalha (Passo 26/50)
// Comandos para o estado sincronizado da batalha ativa e movimentacao de tokens.
// ============================================================================

use crate::app_state::AppState;
use crate::application::combat::dto::{
    AddCombatantResponse, AddCombatantToActiveBattleCommand,
    AdvanceCombatTurnCommand, AdvanceCombatTurnResponse,
    ApplyCombatantHealthDeltaCommand, ApplyCombatantHealthDeltaResponse,
    ApplyConditionToCombatantsCommand, ApplyConditionToCombatantsResponse,
    ExportCombatLogMarkdownCommandDto, ExportCombatLogMarkdownResponseDto,
    GetActiveBattleStateCommand, GetActiveBattleStateResponse,
    HealthMutationDto, HealthMutationResultDto,
    InitiativeQueueEntryDto, MoveCombatantTokenCommand, MoveCombatantTokenResponse,
    PreviousCombatTurnCommand, PreviousCombatTurnResponse,
    RedoBattleActionCommandDto, RedoBattleActionResponseDto,
    RemoveCombatantFromBattleCommand, RemoveCombatantResponse,
    ReorderInitiativeQueueCommand, ReorderInitiativeQueueResponse,
    RollBattleInitiativeCommand, RollBattleInitiativeResponse,
    SetCombatantInitiativeManualCommand, SetCombatantInitiativeManualResponse,
    SetCombatantTurnActionStateCommand, SetCombatantTurnActionStateResponse,
    ToggleBattleDoorCommand, ToggleBattleDoorResponse,
    UndoLastBattleActionCommandDto, UndoLastBattleActionResponseDto,
    UpdateCombatantConditionCommand, UpdateCombatantConditionResponse,
    RemoveCombatantConditionCommand, RemoveCombatantConditionResponse,
    AppendCustomLogNoteCommandDto, AppendCustomLogNoteResponseDto,
    UndoRedoStatusDto,
};
use crate::application::combat::use_cases::{
    AddCombatantToActiveBattleUseCase, AdvanceCombatTurnUseCase,
    ApplyCombatantHealthDeltaUseCase,
    ApplyConditionToCombatantsUseCase,
    AppendCustomLogNoteUseCase,
    ExportCombatLogMarkdownUseCase,
    GetActiveBattleStateUseCase, GetInitiativeQueueUseCase,
    GetUndoRedoStatusUseCase,
    MoveCombatantTokenUseCase, PreviousCombatTurnUseCase,
    RedoBattleActionUseCase,
    RemoveCombatantFromBattleUseCase, ReorderInitiativeQueueUseCase,
    RollBattleInitiativeUseCase, SetCombatantInitiativeManualUseCase,
    SetCombatantTurnActionStateUseCase, ToggleBattleDoorUseCase,
    UndoLastBattleActionUseCase,
    UpdateCombatantConditionUseCase,
    RemoveCombatantConditionUseCase,
    ProcessConditionTicksUseCase,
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

/// Comando IPC: move um token de combatente no grid tÃƒÂ¡tico.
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

/// Comando IPC: adiciona um combatente ÃƒÂ  batalha ativa.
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

/// Comando IPC: rola iniciativa para os combatentes da batalha.
#[tauri::command]
pub async fn roll_battle_initiative(
    state: tauri::AppHandle,
    input: RollBattleInitiativeCommand,
) -> Result<RollBattleInitiativeResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = RollBattleInitiativeUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: avanÃƒÂ§a para o prÃƒÂ³ximo turno da batalha.
#[tauri::command]
pub async fn advance_combat_turn(
    state: tauri::AppHandle,
    input: AdvanceCombatTurnCommand,
) -> Result<AdvanceCombatTurnResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = AdvanceCombatTurnUseCase::new(repo);

    let response = use_case.execute(input.clone()).await?;

    // Emite evento Tauri para sincronizaÃƒÂ§ÃƒÂ£o com VisÃƒÂ£o do Espectador e Modo Live.
    if let Some(ref combatant_id) = response.active_combatant_id {
        let _ = state.emit(
            "battle:turn_changed",
            serde_json::json!({
                "battle_id": input.battle_id,
                "combatant_id": combatant_id,
                "current_turn_index": response.current_turn_index,
                "current_round": response.current_round,
            }),
        );
    }

    Ok(response)
}

/// Comando IPC: volta ao turno anterior da batalha.
#[tauri::command]
pub async fn previous_combat_turn(
    state: tauri::AppHandle,
    input: PreviousCombatTurnCommand,
) -> Result<PreviousCombatTurnResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = PreviousCombatTurnUseCase::new(repo);

    let response = use_case.execute(input.clone()).await?;

    if let Some(ref combatant_id) = response.active_combatant_id {
        let _ = state.emit(
            "battle:turn_changed",
            serde_json::json!({
                "battle_id": input.battle_id,
                "combatant_id": combatant_id,
                "current_turn_index": response.current_turn_index,
                "current_round": response.current_round,
            }),
        );
    }

    Ok(response)
}

/// Comando IPC: define o valor de iniciativa manualmente.
#[tauri::command]
pub async fn set_combatant_initiative_manual(
    state: tauri::AppHandle,
    input: SetCombatantInitiativeManualCommand,
) -> Result<SetCombatantInitiativeManualResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = SetCombatantInitiativeManualUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: reordena a fila de iniciativa.
#[tauri::command]
pub async fn reorder_initiative_queue(
    state: tauri::AppHandle,
    input: ReorderInitiativeQueueCommand,
) -> Result<ReorderInitiativeQueueResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = ReorderInitiativeQueueUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: define o estado de aÃƒÂ§ÃƒÂ£o de turno de um combatente.
#[tauri::command]
pub async fn set_combatant_turn_action_state(
    state: tauri::AppHandle,
    input: SetCombatantTurnActionStateCommand,
) -> Result<SetCombatantTurnActionStateResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = SetCombatantTurnActionStateUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: obtÃƒÂ©m a fila de iniciativa ordenada.
#[tauri::command]
pub async fn get_initiative_queue(
    state: tauri::AppHandle,
    battle_id: String,
) -> Result<Vec<InitiativeQueueEntryDto>, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = GetInitiativeQueueUseCase::new(repo);
    use_case.execute(&battle_id).await
}

/// Comando IPC: aplica delta de saÃƒÂºde/vitalidade a combatentes.
/// Emite evento Tauri 'battle:health_changed' para animaÃƒÂ§ÃƒÂµes VFX e espectador.
#[tauri::command]
pub async fn apply_combatant_health_delta(
    state: tauri::AppHandle,
    input: ApplyCombatantHealthDeltaCommand,
) -> Result<ApplyCombatantHealthDeltaResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = ApplyHealthDeltaUseCase::new(repo);
    let response = use_case.execute(input.clone()).await?;

    // Emite evento para cada combatente afetado.
    for result in &response.results {
        let _ = state.emit(
            "battle:health_changed",
            serde_json::json!({
                "battle_id": input.payload.combatant_ids.first(),
                "combatant_id": result.combatant_id,
                "delta": result.new_hp - result.old_hp,
                "mutation_type": input.payload.mutation_type,
                "new_state": result.new_hp,
                "is_critical_state": result.is_critical_state,
                "is_defeated": result.is_defeated,
            }),
        );
    }

    Ok(response)
}

/// Comando IPC: aplica uma ou mais condições a combatentes da batalha.
/// Emite evento Tauri 'battle:condition_applied' para cada condição aplicada.
#[tauri::command]
pub async fn apply_condition_to_combatants(
    state: tauri::AppHandle,
    input: ApplyConditionToCombatantsCommand,
) -> Result<ApplyConditionToCombatantsResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = ApplyConditionToCombatantsUseCase::new(repo);
    let response = use_case.execute(input).await?;

    for result in &response.results {
        let _ = state.emit(
            "battle:condition_applied",
            serde_json::json!({
                "battle_id": input.targets.first().map(|t| t.combatant_id.as_str()).unwrap_or(""),
                "combatant_id": result.combatant_id,
                "condition_id": result.condition_id,
                "success": result.success,
            }),
        );
    }

    Ok(response)
}

/// Comando IPC: atualiza a duração de uma condição em um combatente.
/// Emite evento Tauri 'battle:condition_updated'.
#[tauri::command]
pub async fn update_combatant_condition(
    state: tauri::AppHandle,
    input: UpdateCombatantConditionCommand,
) -> Result<UpdateCombatantConditionResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = UpdateCombatantConditionUseCase::new(repo);
    let response = use_case.execute(input).await?;

    let _ = state.emit(
        "battle:condition_updated",
        serde_json::json!({
            "battle_id": input.battle_id,
            "combatant_id": input.combatant_id,
            "condition_id": response.condition_id,
            "success": response.success,
        }),
    );

    Ok(response)
}

/// Comando IPC: remove uma condição de um combatente.
/// Emite evento Tauri 'battle:condition_removed'.
#[tauri::command]
pub async fn remove_combatant_condition(
    state: tauri::AppHandle,
    input: RemoveCombatantConditionCommand,
) -> Result<RemoveCombatantConditionResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = RemoveCombatantConditionUseCase::new(repo);
    let response = use_case.execute(input).await?;

    let _ = state.emit(
        "battle:condition_removed",
        serde_json::json!({
            "battle_id": input.battle_id,
            "combatant_id": input.combatant_id,
            "condition_id": response.condition_id,
            "success": response.success,
        }),
    );

    Ok(response)
}

/// Comando IPC: processa ticks de condições no início/fim de turno.
/// Chamado durante advance_combat_turn/previous_combat_turn.
/// Emite eventos Tauri 'battle:condition_expired' e 'battle:condition_recurring'.
#[tauri::command]
pub async fn process_condition_ticks(
    state: tauri::AppHandle,
    battle_id: String,
) -> Result<TurnTransitionResult, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = ProcessConditionTicksUseCase::new(repo);
    let result = use_case.execute(&battle_id).await?;

    for expired in &result.expired_conditions {
        let _ = state.emit(
            "battle:condition_expired",
            serde_json::json!({
                "battle_id": battle_id,
                "combatant_id": expired.combatant_id,
                "condition_id": expired.condition_id,
                "condition_name": expired.condition_name,
            }),
        );
    }

    for triggered in &result.triggered_effects {
        let _ = state.emit(
            "battle:condition_recurring",
            serde_json::json!({
                "battle_id": battle_id,
                "combatant_id": triggered.combatant_id,
                "condition_id": triggered.condition_id,
                "condition_name": triggered.condition_name,
                "trigger_description": triggered.trigger_description,
            }),
        );
    }

    Ok(result)
}

// ============================================================================
// Comandos IPC de Log de Combate e Undo/Redo (Passo 31/50)
// ============================================================================

/// Comando IPC: desfazer última ação da batalha.
/// Restaura atomicamente o estado anterior no SQLite e registra entrada no log.
/// Emite evento Tauri 'battle:state_restored'.
#[tauri::command]
pub async fn undo_last_battle_action(
    state: tauri::AppHandle,
    input: UndoLastBattleActionCommandDto,
) -> Result<UndoLastBattleActionResponseDto, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = UndoLastBattleActionUseCase::new(repo);
    let response = use_case.execute(input).await?;

    let _ = state.emit(
        "battle:state_restored",
        serde_json::json!({
            "battle_id": input.battle_id,
            "action": "undo",
            "undone_action_label": response.undone_action_label,
            "can_undo": response.can_undo,
            "can_redo": response.can_redo,
        }),
    );

    Ok(response)
}

/// Comando IPC: refazer ação desfeita.
/// Reaplica a ação desfeita caso o mestre tenha apertado Ctrl+Z por engano.
/// Emite evento Tauri 'battle:state_restored'.
#[tauri::command]
pub async fn redo_battle_action(
    state: tauri::AppHandle,
    input: RedoBattleActionCommandDto,
) -> Result<RedoBattleActionResponseDto, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = RedoBattleActionUseCase::new(repo);
    let response = use_case.execute(input).await?;

    let _ = state.emit(
        "battle:state_restored",
        serde_json::json!({
            "battle_id": input.battle_id,
            "action": "redo",
            "redone_action_label": response.redone_action_label,
            "can_undo": response.can_undo,
            "can_redo": response.can_redo,
        }),
    );

    Ok(response)
}

/// Comando IPC: adicionar nota personalizada ao log de combate.
#[tauri::command]
pub async fn append_custom_combat_log_note(
    state: tauri::AppHandle,
    input: AppendCustomLogNoteCommandDto,
) -> Result<AppendCustomLogNoteResponseDto, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteCombatRepository::new(app_state.db.clone());
    let use_case = AppendCustomLogNoteUseCase::new(repo);
    let response = use_case.execute(input).await?;

    let _ = state.emit(
        "battle:combat_log_entry",
        serde_json::json!({
            "battle_id": input.battle_id,
            "entry_id": response.entry_id,
            "message": input.message,
            "is_secret_gm_only": input.is_secret_gm_only,
        }),
    );

    Ok(response)
}

/// Comando IPC: exportar log de combate em Markdown.
#[tauri::command]
pub async fn export_combat_log_markdown(
    state: tauri::AppHandle,
    input: ExportCombatLogMarkdownCommandDto,
) -> Result<ExportCombatLogMarkdownR
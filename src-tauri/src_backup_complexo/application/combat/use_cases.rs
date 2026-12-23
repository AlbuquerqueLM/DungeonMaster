// ============================================================================
// DungeonMaster Ã¢â‚¬â€ Casos de Uso de Combate (Passo 26/50)
// OrquestraÃƒÂ§ÃƒÂ£o sobre BattleRepository para estado de batalha ativa.
// ============================================================================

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
use crate::infrastructure::database::combat_repository::SqliteCombatRepository;
use crate::domain::combat::repository::BattleRepository;
use crate::domain::combat::TurnTransitionResult;
use crate::error::AppError;

/// Caso de uso: obter estado da batalha ativa.
pub struct GetActiveBattleStateUseCase {
    repo: SqliteCombatRepository,
}

impl GetActiveBattleStateUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: GetActiveBattleStateCommand,
    ) -> Result<GetActiveBattleStateResponse, crate::error::AppError> {
        let state = self.repo.get_active_battle_state(input.into()).await?;
        Ok(GetActiveBattleStateResponse { state })
    }
}

/// Caso de uso: mover token de combatente.
pub struct MoveCombatantTokenUseCase {
    repo: SqliteCombatRepository,
}

impl MoveCombatantTokenUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: MoveCombatantTokenCommand,
    ) -> Result<MoveCombatantTokenResponse, crate::error::AppError> {
        let combatant = self.repo.update_combatant_position(input.into()).await?;
        Ok(MoveCombatantTokenResponse {
            combatant_id: combatant.id,
            grid_x: combatant.grid_x,
            grid_y: combatant.grid_y,
        })
    }
}

/// Caso de uso: alternar estado de porta.
pub struct ToggleBattleDoorUseCase {
    repo: SqliteCombatRepository,
}

impl ToggleBattleDoorUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ToggleBattleDoorCommand,
    ) -> Result<ToggleBattleDoorResponse, crate::error::AppError> {
        let state = self.repo.toggle_battle_door(input.into()).await?;
        Ok(ToggleBattleDoorResponse {
            wall_id: input.door_wall_id,
            state,
        })
    }
}

/// Caso de uso: adicionar combatente ÃƒÂ  batalha ativa.
pub struct AddCombatantToActiveBattleUseCase {
    repo: SqliteCombatRepository,
}

impl AddCombatantToActiveBattleUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: AddCombatantToActiveBattleCommand,
    ) -> Result<AddCombatantResponse, crate::error::AppError> {
        let combatant = self.repo.add_combatant(input.into()).await?;
        Ok(AddCombatantResponse {
            combatant: combatant.into(),
        })
    }
}

/// Caso de uso: remover combatente da batalha.
pub struct RemoveCombatantFromBattleUseCase {
    repo: SqliteCombatRepository,
}

impl RemoveCombatantFromBattleUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: RemoveCombatantFromBattleCommand,
    ) -> Result<RemoveCombatantResponse, crate::error::AppError> {
        self.repo.remove_combatant(input.into()).await?;
        Ok(RemoveCombatantResponse {
            combatant_id: input.combatant_id,
            success: true,
        })
    }
}

/// Caso de uso: rolar iniciativa da batalha.
pub struct RollBattleInitiativeUseCase {
    repo: SqliteCombatRepository,
}

impl RollBattleInitiativeUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: RollBattleInitiativeCommand,
    ) -> Result<RollBattleInitiativeResponse, crate::error::AppError> {
        let results = self.repo.roll_battle_initiative(input.into()).await?;
        // ObtÃƒÂ©m o estado atualizado da batalha para current_round e current_turn_index.
        let battle = self
            .repo
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nÃƒÂ£o encontrada: {}", input.battle_id))
            })?;
        Ok(RollBattleInitiativeResponse {
            results: results
                .into_iter()
                .map(|r| InitiativeRollResultDto {
                    combatant_id: r.combatant_id,
                    initiative_value: r.initiative_value,
                    roll_raw: r.roll_raw,
                    modifier: r.modifier,
                })
                .collect(),
            current_round: battle.current_round,
            current_turn_index: battle.current_turn_index,
        })
    }
}

/// Caso de uso: avanÃƒÂ§ar para o prÃƒÂ³ximo turno.
pub struct AdvanceCombatTurnUseCase {
    repo: SqliteCombatRepository,
}

impl AdvanceCombatTurnUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: AdvanceCombatTurnCommand,
    ) -> Result<AdvanceCombatTurnResponse, crate::error::AppError> {
        self.repo.advance_combat_turn(input.into()).await
    }
}

/// Caso de uso: voltar ao turno anterior.
pub struct PreviousCombatTurnUseCase {
    repo: SqliteCombatRepository,
}

impl PreviousCombatTurnUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: PreviousCombatTurnCommand,
    ) -> Result<PreviousCombatTurnResponse, crate::error::AppError> {
        self.repo.previous_combat_turn(input.into()).await
    }
}

/// Caso de uso: definir iniciativa manualmente.
pub struct SetCombatantInitiativeManualUseCase {
    repo: SqliteCombatRepository,
}

impl SetCombatantInitiativeManualUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: SetCombatantInitiativeManualCommand,
    ) -> Result<SetCombatantInitiativeManualResponse, crate::error::AppError> {
        let combatant = self.repo.set_combatant_initiative_manual(input.into()).await?;
        Ok(SetCombatantInitiativeManualResponse {
            combatant_id: combatant.id,
            initiative: combatant.initiative,
        })
    }
}

/// Caso de uso: reordenar fila de iniciativa.
pub struct ReorderInitiativeQueueUseCase {
    repo: SqliteCombatRepository,
}

impl ReorderInitiativeQueueUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ReorderInitiativeQueueCommand,
    ) -> Result<ReorderInitiativeQueueResponse, crate::error::AppError> {
        let ids = self.repo.reorder_initiative_queue(input.into()).await?;
        Ok(ReorderInitiativeQueueResponse {
            ordered_combatant_ids: ids,
        })
    }
}

/// Caso de uso: definir estado de aÃƒÂ§ÃƒÂ£o de turno.
pub struct SetCombatantTurnActionStateUseCase {
    repo: SqliteCombatRepository,
}

impl SetCombatantTurnActionStateUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: SetCombatantTurnActionStateCommand,
    ) -> Result<SetCombatantTurnActionStateResponse, crate::error::AppError> {
        let state = self.repo.set_combatant_turn_action_state(input.into()).await?;
        Ok(SetCombatantTurnActionStateResponse {
            combatant_id: input.combatant_id,
            state: state.as_str().to_string(),
        })
    }
}

/// Caso de uso: obter fila de iniciativa ordenada.
pub struct GetInitiativeQueueUseCase {
    repo: SqliteCombatRepository,
}

impl GetInitiativeQueueUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        battle_id: &str,
    ) -> Result<Vec<InitiativeQueueEntryDto>, crate::error::AppError> {
        let entries = self.repo.get_initiative_queue(battle_id).await?;
        Ok(entries
            .into_iter()
            .map(|e| InitiativeQueueEntryDto::from(e))
            .collect())
    }
}

/// Caso de uso: aplicar delta de saÃƒÂºde a combatentes.
pub struct ApplyHealthDeltaUseCase {
    repo: SqliteCombatRepository,
}

impl ApplyHealthDeltaUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ApplyCombatantHealthDeltaCommand,
    ) -> Result<ApplyCombatantHealthDeltaResponse, crate::error::AppError> {
        let response = self.repo.apply_combatant_health_delta(input.into()).await?;
        Ok(ApplyCombatantHealthDeltaResponse {
            results: response
                .results
                .into_iter()
                .map(|r| HealthMutationResultDto::from(r))
                .collect(),
        })
    }
}

/// Caso de uso: aplicar uma ou mais condições a combatentes.
pub struct ApplyConditionToCombatantsUseCase {
    repo: SqliteCombatRepository,
}

impl ApplyConditionToCombatantsUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ApplyConditionToCombatantsCommand,
    ) -> Result<ApplyConditionToCombatantsResponse, crate::error::AppError> {
        self.repo.apply_condition_to_combatants(input).await
    }
}

/// Caso de uso: atualizar a duração de uma condição em um combatente.
pub struct UpdateCombatantConditionUseCase {
    repo: SqliteCombatRepository,
}

impl UpdateCombatantConditionUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdateCombatantConditionCommand,
    ) -> Result<UpdateCombatantConditionResponse, crate::error::AppError> {
        self.repo.update_combatant_condition(input).await
    }
}

/// Caso de uso: remover uma condição de um combatente.
pub struct RemoveCombatantConditionUseCase {
    repo: SqliteCombatRepository,
}

impl RemoveCombatantConditionUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: RemoveCombatantConditionCommand,
    ) -> Result<RemoveCombatantConditionResponse, crate::error::AppError> {
        self.repo.remove_combatant_condition(input).await
    }
}

/// Caso de uso: processar ticks de condições no início/fim de turno.
pub struct ProcessConditionTicksUseCase {
    repo: SqliteCombatRepository,
}

impl ProcessConditionTicksUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        battle_id: &str,
    ) -> Result<TurnTransitionResult, crate::error::AppError> {
        self.repo.process_condition_ticks(battle_id).await
    }
}

// ============================================================================
// Casos de uso de Log de Combate e Undo/Redo (Passo 31/50)
// ============================================================================

use crate::application::combat::dto::{
    UndoLastBattleActionCommandDto, UndoLastBattleActionResponseDto,
    RedoBattleActionCommandDto, RedoBattleActionResponseDto,
    AppendCustomLogNoteCommandDto, AppendCustomLogNoteResponseDto,
    ExportCombatLogMarkdownCommandDto, ExportCombatLogMarkdownResponseDto,
    UndoRedoStatusDto,
};
use crate::domain::combat::{
    UndoLastBattleActionCommand, RedoBattleActionCommand,
    AppendCustomLogNoteCommand, ExportCombatLogMarkdownCommand,
};

/// Caso de uso: desfazer última ação da batalha.
pub struct UndoLastBattleActionUseCase {
    repo: SqliteCombatRepository,
}

impl UndoLastBattleActionUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UndoLastBattleActionCommandDto,
    ) -> Result<UndoLastBattleActionResponseDto, crate::error::AppError> {
        let response = self.repo.undo_last_battle_action(input.into()).await?;
        Ok(UndoLastBattleActionResponseDto::from(response))
    }
}

/// Caso de uso: refazer ação desfeita.
pub struct RedoBattleActionUseCase {
    repo: SqliteCombatRepository,
}

impl RedoBattleActionUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: RedoBattleActionCommandDto,
    ) -> Result<RedoBattleActionResponseDto, crate::error::AppError> {
        let response = self.repo.redo_battle_action(input.into()).await?;
        Ok(RedoBattleActionResponseDto::from(response))
    }
}

/// Caso de uso: adicionar nota personalizada ao log de combate.
pub struct AppendCustomLogNoteUseCase {
    repo: SqliteCombatRepository,
}

impl AppendCustomLogNoteUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: AppendCustomLogNoteCommandDto,
    ) -> Result<AppendCustomLogNoteResponseDto, crate::error::AppError> {
        let response = self.repo.append_custom_log_note(input.into()).await?;
        Ok(AppendCustomLogNoteResponseDto::from(response))
    }
}

/// Caso de uso: exportar log de combate em Markdown.
pub struct ExportCombatLogMarkdownUseCase {
    repo: SqliteCombatRepository,
}

impl ExportCombatLogMarkdownUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ExportCombatLogMarkdownCommandDto,
    ) -> Result<ExportCombatLogMarkdownResponseDto, crate::error::AppError> {
        let response = self.repo.export_combat_log_markdown(input.into()).await?;
        Ok(ExportCombatLogMarkdownResponseDto::from(response))
    }
}

/// Caso de uso: obter status de Undo/Redo.
pub struct GetUndoRedoStatusUseCase {
    repo: SqliteCombatRepository,
}

impl GetUnd
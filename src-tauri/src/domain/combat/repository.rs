// ============================================================================
// DungeonMaster — Trait de Repositório de Combate (Passo 26/50)
// Contrato agnóstico de framework para persistência de estado de batalha ativa
// e movimentação de tokens no tabuleiro tático.
// ============================================================================

use crate::domain::combat::{
    ActiveBattleState, AddCombatantToActiveBattleCommand, AdvanceCombatTurnCommand,
    ApplyCombatantHealthDeltaCommand, ApplyCombatantHealthDeltaResponse,
    ApplyConditionToCombatantsCommand, ApplyConditionToCombatantsResponse, Battle, Combatant,
    CombatLogEntryDto, ExportCombatLogMarkdownCommand, ExportCombatLogMarkdownResponse,
    GetActiveBattleStateCommand, InitiativeQueueEntry,
    MoveCombatantTokenCommand, PreviousCombatTurnCommand,
    RemoveCombatantFromBattleCommand, ReorderInitiativeQueueCommand,
    RollBattleInitiativeCommand, SetCombatantInitiativeManualCommand,
    SetCombatantTurnActionStateCommand, ToggleBattleDoorCommand,
    InitiativeRollResult, AdvanceCombatTurnResponse, PreviousCombatTurnResponse,
    TurnActionState, UndoLastBattleActionCommand, UndoLastBattleActionResponse,
    RedoBattleActionCommand, RedoBattleActionResponse,
    UpdateCombatantConditionCommand, UpdateCombatantConditionResponse,
    RemoveCombatantConditionCommand, RemoveCombatantConditionResponse,
    TurnTransitionResult, UndoRedoStatus,
    AppendCustomLogNoteCommand, AppendCustomLogNoteResponse,
};
use crate::error::AppError;
use async_trait::async_trait;

/// Contrato de persistência de batalhas ativas e combatentes.
#[async_trait]
pub trait BattleRepository: Send + Sync {
    /// Busca a batalha ativa de uma campanha (apenas uma por campanha).
    async fn find_active_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Option<Battle>, AppError>;

    /// Busca a batalha ativa hidratada com combatentes, efeitos e estados de porta.
    async fn get_active_battle_state(
        &self,
        input: GetActiveBattleStateCommand,
    ) -> Result<ActiveBattleState, AppError>;

    /// Atualiza a posição de um combatente no grid de forma atômica.
    async fn update_combatant_position(
        &self,
        input: MoveCombatantTokenCommand,
    ) -> Result<Combatant, AppError>;

    /// Alterna o estado de uma porta interativa (OPEN <-> CLOSED).
    async fn toggle_battle_door(
        &self,
        input: ToggleBattleDoorCommand,
    ) -> Result<String, AppError>;

    /// Adiciona um combatente à batalha ativa.
    async fn add_combatant(
        &self,
        input: AddCombatantToActiveBattleCommand,
    ) -> Result<Combatant, AppError>;

    /// Remove um combatente da batalha.
    async fn remove_combatant(
        &self,
        input: RemoveCombatantFromBattleCommand,
    ) -> Result<(), AppError>;

    /// Rola iniciativa para os combatentes da batalha.
    async fn roll_battle_initiative(
        &self,
        input: RollBattleInitiativeCommand,
    ) -> Result<Vec<InitiativeRollResult>, AppError>;

    /// Avança para o próximo turno elegível.
    async fn advance_combat_turn(
        &self,
        input: AdvanceCombatTurnCommand,
    ) -> Result<AdvanceCombatTurnResponse, AppError>;

    /// Volta ao turno anterior.
    async fn previous_combat_turn(
        &self,
        input: PreviousCombatTurnCommand,
    ) -> Result<PreviousCombatTurnResponse, AppError>;

    /// Define o valor de iniciativa manualmente.
    async fn set_combatant_initiative_manual(
        &self,
        input: SetCombatantInitiativeManualCommand,
    ) -> Result<Combatant, AppError>;

    /// Reordena a fila de iniciativa por IDs ordenados.
    async fn reorder_initiative_queue(
        &self,
        input: ReorderInitiativeQueueCommand,
    ) -> Result<Vec<String>, AppError>;

    /// Define o estado de ação de turno de um combatente.
    async fn set_combatant_turn_action_state(
        &self,
        input: SetCombatantTurnActionStateCommand,
    ) -> Result<TurnActionState, AppError>;

    /// Obtém a fila de iniciativa ordenada com estados de turno.
    async fn get_initiative_queue(
        &self,
        battle_id: &str,
    ) -> Result<Vec<InitiativeQueueEntry>, AppError>;

    /// Aplica delta de saúde/vitalidade a um ou mais combatentes.
    async fn apply_combatant_health_delta(
        &self,
        input: ApplyCombatantHealthDeltaCommand,
    ) -> Result<ApplyCombatantHealthDeltaResponse, AppError>;

    /// Aplica uma ou mais condições a combatentes da batalha.
    async fn apply_condition_to_combatants(
        &self,
        input: ApplyConditionToCombatantsCommand,
    ) -> Result<ApplyConditionToCombatantsResponse, AppError>;

    /// Atualiza a duração de uma condição em um combatente.
    async fn update_combatant_condition(
        &self,
        input: UpdateCombatantConditionCommand,
    ) -> Result<UpdateCombatantConditionResponse, AppError>;

    /// Remove uma condição de um combatente.
    async fn remove_combatant_condition(
        &self,
        input: RemoveCombatantConditionCommand,
    ) -> Result<RemoveCombatantConditionResponse, AppError>;

    /// Processa ticks de condições no início/fim de turno.
    /// Chamado durante advance_combat_turn/previous_combat_turn.
    async fn process_condition_ticks(
        &self,
        battle_id: &str,
    ) -> Result<TurnTransitionResult, AppError>;

    /// Captura um snapshot do estado atual da batalha para a pilha de histórico.
    async fn capture_battle_snapshot(
        &self,
        battle_id: &str,
        action_label: String,
    ) -> Result<(), AppError>;

    /// Desfaz a última ação registrada na pilha de histórico.
    async fn undo_last_battle_action(
        &self,
        input: UndoLastBattleActionCommand,
    ) -> Result<UndoLastBattleActionResponse, AppError>;

    /// Refaz a última ação desfeita.
    async fn redo_battle_action(
        &self,
        input: RedoBattleActionCommand,
    ) -> Result<RedoBattleActionResponse, AppError>;

    /// Obtém o log cronológico de combate de uma batalha.
    async fn get_combat_log(
        &self,
        battle_id: &str,
    ) -> Result<Vec<CombatLogEntryDto>, AppError>;

    /// Adiciona uma nota personalizada ao log de combate.
    async fn append_custom_log_note(
        &self,
        input: AppendCustomLogNoteCommand,
    ) -> Result<AppendCustomLogNoteResponse, AppError>;

    /// Exporta o log de combate em formato Markdown.
    async fn export_combat_log_markdown(
        &self,
        input: ExportCombatLogMarkdownCommand,
    ) -> Result<ExportCombatLogMarkdownResponse, AppError>;

    /// Retorna o status de Undo/Redo para uma batalha.
    async fn get_undo_redo_status(
        &self,
        battle_id: &str,
    ) -> Result<UndoRedoStatus, AppError>;
}

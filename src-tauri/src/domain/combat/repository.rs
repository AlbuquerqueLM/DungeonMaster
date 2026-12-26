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
}

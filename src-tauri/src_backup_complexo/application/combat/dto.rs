// ============================================================================
// DungeonMaster Ã¢â‚¬â€ DTOs de Combate (Passo 26/50)
// Comandos e respostas serializados via serde para IPC de batalha ativa.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::combat::{
    ActiveBattleState, AddCombatantToActiveBattleCommand, AdvanceCombatTurnCommand,
    Battle, BattleDoorStateDto, GetActiveBattleStateCommand,
    InitiativeQueueEntry, MoveCombatantTokenCommand,
    PreviousCombatTurnCommand, RemoveCombatantFromBattleCommand,
    ReorderInitiativeQueueCommand, RollBattleInitiativeCommand,
    SetCombatantInitiativeManualCommand, SetCombatantTurnActionStateCommand,
    ToggleBattleDoorCommand,
};

/// Comando de entrada: obter estado da batalha ativa.
#[derive(Debug, Clone, Deserialize)]
pub struct GetActiveBattleStateCommand {
    pub campaign_id: String,
}

/// Resposta de obtenÃƒÂ§ÃƒÂ£o de estado da batalha ativa.
#[derive(Debug, Clone, Serialize)]
pub struct GetActiveBattleStateResponse {
    pub state: ActiveBattleState,
}

/// Comando de entrada: mover token de combatente.
#[derive(Debug, Clone, Deserialize)]
pub struct MoveCombatantTokenCommand {
    pub battle_id: String,
    pub combatant_id: String,
    pub target_grid_x: i32,
    pub target_grid_y: i32,
    pub force_teleport: Option<bool>,
}

/// Resposta de movimento de token.
#[derive(Debug, Clone, Serialize)]
pub struct MoveCombatantTokenResponse {
    pub combatant_id: String,
    pub grid_x: i32,
    pub grid_y: i32,
}

/// Comando de entrada: alternar estado de porta.
#[derive(Debug, Clone, Deserialize)]
pub struct ToggleBattleDoorCommand {
    pub battle_id: String,
    pub door_wall_id: String,
}

/// Resposta de alternÃƒÂ¢ncia de porta.
#[derive(Debug, Clone, Serialize)]
pub struct ToggleBattleDoorResponse {
    pub wall_id: String,
    pub state: String,
}

/// Comando de entrada: adicionar combatente ÃƒÂ  batalha ativa.
#[derive(Debug, Clone, Deserialize)]
pub struct AddCombatantToActiveBattleCommand {
    pub battle_id: String,
    pub name: String,
    pub faction: String,
    pub grid_x: i32,
    pub grid_y: i32,
    pub width_cells: Option<i32>,
    pub height_cells: Option<i32>,
    pub token_path: Option<String>,
    pub hp: Option<i32>,
    pub hp_temp: Option<i32>,
    pub max_hp: Option<i32>,
    pub ac: Option<i32>,
    pub initiative: Option<i32>,
    pub conditions_json: Option<String>,
    pub sheet_id: Option<String>,
}

/// Resposta de adiÃƒÂ§ÃƒÂ£o de combatente.
#[derive(Debug, Clone, Serialize)]
pub struct AddCombatantResponse {
    pub combatant: CombatantDto,
}

/// DTO de combatente para exposiÃƒÂ§ÃƒÂ£o no frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CombatantDto {
    pub id: String,
    pub battle_id: String,
    pub name: String,
    pub faction: String,
    pub grid_x: i32,
    pub grid_y: i32,
    pub width_cells: i32,
    pub height_cells: i32,
    pub token_path: Option<String>,
    pub hp: i32,
    pub hp_temp: i32,
    pub max_hp: i32,
    pub ac: i32,
    pub initiative: i32,
    pub initiative_bonus: i32,
    pub initiative_roll_value: i32,
    pub conditions_json: String,
    pub turn_action_state: String,
    pub sheet_id: Option<String>,
    pub is_alive: bool,
    pub created_at: String,
    pub updated_at: String,
}

/// Comando de entrada: remover combatente da batalha.
#[derive(Debug, Clone, Deserialize)]
pub struct RemoveCombatantFromBattleCommand {
    pub battle_id: String,
    pub combatant_id: String,
}

/// Resposta de remoÃƒÂ§ÃƒÂ£o de combatente.
#[derive(Debug, Clone, Serialize)]
pub struct RemoveCombatantResponse {
    pub combatant_id: String,
    pub success: bool,
}

/// ConversÃƒÂµes de dominio para DTO.
impl From<crate::domain::combat::Combatant> for CombatantDto {
    fn from(c: crate::domain::combat::Combatant) -> Self {
        Self {
            id: c.id,
            battle_id: c.battle_id,
            name: c.name,
            faction: c.faction,
            grid_x: c.grid_x,
            grid_y: c.grid_y,
            width_cells: c.width_cells,
            height_cells: c.height_cells,
            token_path: c.token_path,
            hp: c.hp,
            max_hp: c.max_hp,
            ac: c.ac,
            initiative: c.initiative,
            initiative_bonus: c.initiative_bonus,
            initiative_roll_value: c.initiative_roll_value,
            conditions_json: c.conditions_json,
            turn_action_state: c.turn_action_state,
            sheet_id: c.sheet_id,
            is_alive: c.is_alive,
            created_at: c.created_at,
            updated_at: c.updated_at,
        }
    }
}

/// ConversÃƒÂ£o de comando de aplicaÃƒÂ§ÃƒÂ£o para comando de domÃƒÂ­nio.
impl From<GetActiveBattleStateCommand>
    for crate::domain::combat::GetActiveBattleStateCommand
{
    fn from(cmd: GetActiveBattleStateCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
        }
    }
}

impl From<MoveCombatantTokenCommand>
    for crate::domain::combat::MoveCombatantTokenCommand
{
    fn from(cmd: MoveCombatantTokenCommand) -> Self {
        Self {
            battle_id: cmd.battle_id,
            combatant_id: cmd.combatant_id,
            target_grid_x: cmd.target_grid_x,
            target_grid_y: cmd.target_grid_y,
            force_teleport: cmd.force_teleport,
        }
    }
}

impl From<ToggleBattleDoorCommand>
    for crate::domain::combat::ToggleBattleDoorCommand
{
    fn from(cmd: ToggleBattleDoorCommand) -> Self {
        Self {
            battle_id: cmd.battle_id,
            door_wall_id: cmd.door_wall_id,
        }
    }
}

impl From<AddCombatantToActiveBattleCommand>
    for crate::domain::combat::AddCombatantToActiveBattleCommand
{
    fn from(cmd: AddCombatantToActiveBattleCommand) -> Self {
        Self {
            battle_id: cmd.battle_id,
            name: cmd.name,
            faction: cmd.faction,
            grid_x: cmd.grid_x,
            grid_y: cmd.grid_y,
            width_cells: cmd.width_cells,
            height_cells: cmd.height_cells,
            token_path: cmd.token_path,
            hp: cmd.hp,
            hp_temp: cmd.hp_temp,
            max_hp: cmd.max_hp,
            ac: cmd.ac,
            initiative: cmd.initiative,
            conditions_json: cmd.conditions_json,
            sheet_id: cmd.sheet_id,
        }
    }
}

impl From<RemoveCombatantFromBattleCommand>
    for crate::domain::combat::RemoveCombatantFromBattleCommand
{
    fn from(cmd: RemoveCombatantFromBattleCommand) -> Self {
        Self {
            battle_id: cmd.battle_id,
            combatant_id: cmd.combatant_id,
        }
    }
}

/// Comando de entrada: rolar iniciativa da batalha.
#[derive(Debug, Clone, Deserialize)]
pub struct RollBattleInitiativeCommand {
    pub battle_id: String,
    pub mode: String,
}

/// Resposta de rolagem de iniciativa.
#[derive(Debug, Clone, Serialize)]
pub struct RollBattleInitiativeResponse {
    pub results: Vec<InitiativeRollResultDto>,
    pub current_round: i32,
    pub current_turn_index: i32,
}

/// DTO de resultado de rolagem de iniciativa.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InitiativeRollResultDto {
    pub combatant_id: String,
    pub initiative_value: i32,
    pub roll_raw: i32,
    pub modifier: i32,
}

/// Comando de entrada: avanÃƒÂ§ar para o prÃƒÂ³ximo turno.
#[derive(Debug, Clone, Deserialize)]
pub struct AdvanceCombatTurnCommand {
    pub battle_id: String,
}

/// Resposta de avanÃƒÂ§o de turno.
#[derive(Debug, Clone, Serialize)]
pub struct AdvanceCombatTurnResponse {
    pub current_turn_index: i32,
    pub current_round: i32,
    pub active_combatant_id: Option<String>,
    pub turned_advanced: bool,
}

/// Comando de entrada: voltar ao turno anterior.
#[derive(Debug, Clone, Deserialize)]
pub struct PreviousCombatTurnCommand {
    pub battle_id: String,
}

/// Resposta de turno anterior.
#[derive(Debug, Clone, Serialize)]
pub struct PreviousCombatTurnResponse {
    pub current_turn_index: i32,
    pub current_round: i32,
    pub active_combatant_id: Option<String>,
}

/// Comando de entrada: definir iniciativa manualmente.
#[derive(Debug, Clone, Deserialize)]
pub struct SetCombatantInitiativeManualCommand {
    pub battle_id: String,
    pub combatant_id: String,
    pub new_initiative: i32,
}

/// Resposta de definiÃƒÂ§ÃƒÂ£o manual de iniciativa.
#[derive(Debug, Clone, Serialize)]
pub struct SetCombatantInitiativeManualResponse {
    pub combatant_id: String,
    pub initiative: i32,
}

/// Comando de entrada: reordenar fila de iniciativa.
#[derive(Debug, Clone, Deserialize)]
pub struct ReorderInitiativeQueueCommand {
    pub battle_id: String,
    pub ordered_combatant_ids: Vec<String>,
}

/// Resposta de reordenaÃƒÂ§ÃƒÂ£o de fila.
#[derive(Debug, Clone, Serialize)]
pub struct ReorderInitiativeQueueResponse {
    pub ordered_combatant_ids: Vec<String>,
}

/// Comando de entrada: definir estado de aÃƒÂ§ÃƒÂ£o de turno.
#[derive(Debug, Clone, Deserialize)]
pub struct SetCombatantTurnActionStateCommand {
    pub battle_id: String,
    pub combatant_id: String,
    pub state: String,
    pub note: Option<String>,
}

/// Resposta de definiÃƒÂ§ÃƒÂ£o de estado de aÃƒÂ§ÃƒÂ£o.
#[derive(Debug, Clone, Serialize)]
pub struct SetCombatantTurnActionStateResponse {
    pub combatant_id: String,
    pub state: String,
}

/// DTO de entrada de fila de iniciativa para exposiÃƒÂ§ÃƒÂ£o no frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InitiativeQueueEntryDto {
    pub combatant_id: String,
    pub name: String,
    pub initiative: i32,
    pub turn_action_state: String,
    pub is_active_turn: bool,
    pub is_defeated: bool,
}

/// ConversÃƒÂµes de comando de aplicaÃƒÂ§ÃƒÂ£o para comando de domÃƒÂ­nio.
impl From<RollBattleInitiativeCommand>
    for crate::domain::combat::RollBattleInitiativeCommand
{
    fn from(cmd: RollBattleInitiativeCommand) -> Self {
        Self {
            battle_id: cmd.battle_id,
            mode: cmd.mode,
        }
    }
}

impl From<AdvanceCombatTurnCommand>
    for crate::domain::combat::AdvanceCombatTurnCommand
{
    fn from(cmd: AdvanceCombatTurnCommand) -> Self {
        Self { battle_id: cmd.battle_id }
    }
}

impl From<PreviousCombatTurnCommand>
    for crate::domain::combat::PreviousCombatTurnCommand
{
    fn from(cmd: PreviousCombatTurnCommand) -> Self {
        Self { battle_id: cmd.battle_id }
    }
}

impl From<SetCombatantInitiativeManualCommand>
    for crate::domain::combat::SetCombatantInitiativeManualCommand
{
    fn from(cmd: SetCombatantInitiativeManualCommand) -> Self {
        Self {
            battle_id: cmd.battle_id,
            combatant_id: cmd.combatant_id,
            new_initiative: cmd.new_initiative,
        }
    }
}

impl From<ReorderInitiativeQueueCommand>
    for crate::domain::combat::ReorderInitiativeQueueCommand
{
    fn from(cmd: ReorderInitiativeQueueCommand) -> Self {
        Self {
            battle_id: cmd.battle_id,
            ordered_combatant_ids: cmd.ordered_combatant_ids,
        }
    }
}

impl From<SetCombatantTurnActionStateCommand>
    for crate::domain::combat::SetCombatantTurnActionStateCommand
{
    fn from(cmd: SetCombatantTurnActionStateCommand) -> Self {
        Self {
            battle_id: cmd.battle_id,
            combatant_id: cmd.combatant_id,
            state: cmd.state,
            note: cmd.note,
        }
    }
}

/// ConversÃƒÂ£o de IntiativeQueueEntry (domÃƒÂ­nio) para InitiativeQueueEntryDto (aplicaÃƒÂ§ÃƒÂ£o).
impl From<crate::domain::combat::InitiativeQueueEntry> for InitiativeQueueEntryDto {
    fn from(e: crate::domain::combat::InitiativeQueueEntry) -> Self {
        Self {
            combatant_id: e.combatant_id,
            name: e.name,
            initiative: e.initiative,
            turn_action_state: e.turn_action_state,
            is_active_turn: e.is_active_turn,
            is_defeated: e.is_defeated,
        }
    }
}

/// Comando de entrada: aplicar delta de saÃƒÂºde a combatentes.
#[derive(Debug, Clone, Deserialize)]
pub struct HealthMutationDto {
    pub combatant_ids: Vec<String>,
    pub mutation_type: String,
    pub amount: i32,
    pub damage_type: Option<String>,
    pub is_critical: bool,
    pub note: Option<String>,
}

/// Comando de entrada: aplicar delta de saÃƒÂºde na batalha.
#[derive(Debug, Clone, Deserialize)]
pub struct ApplyCombatantHealthDeltaCommand {
    pub battle_id: String,
    pub payload: HealthMutationDto,
}

/// Resposta de aplicaÃƒÂ§ÃƒÂ£o de delta de saÃƒÂºde.
#[derive(Debug, Clone, Serialize)]
pub struct ApplyCombatantHealthDeltaResponse {
    pub results: Vec<HealthMutationResultDto>,
}

/// DTO de resultado de mutaÃƒÂ§ÃƒÂ£o de saÃƒÂºde.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HealthMutationResultDto {
    pub combatant_id: String,
    pub old_hp: i32,
    pub new_hp: i32,
    pub hp_temp: i32,
    pub old_max_hp: i32,
    pub new_max_hp: i32,
    pub wound_track_change: Option<String>,
    pub fatigue_change: Option<i32>,
    pub conditions_changed: Option<Vec<String>>,
    pub is_defeated: bool,
    pub is_critical_state: bool,
}

/// ConversÃƒÂµes de comando de aplicaÃƒÂ§ÃƒÂ£o para comando de domÃƒÂ­nio (saÃƒÂºde).
impl From<ApplyCombatantHealthDeltaCommand>
    for crate::domain::combat::ApplyCombatantHealthDeltaCommand
{
    fn from(cmd: ApplyCombatantHealthDeltaCommand) -> Self {
        Self {
            battle_id: cmd.battle_id,
            payload: crate::domain::combat::HealthMutationDto {
                combatant_ids: cmd.payload.combatant_ids,
                mutation_type: cmd.payload.mutation_type,
                amount: cmd.payload.amount,
                damage_type: cmd.payload.damage_type,
                is_critical: cmd.payload.is_critical,
                note: cmd.payload.note,
            },
        }
    }
}

/// ConversÃƒÂ£o de HealthMutationResultDto (domÃƒÂ­nio) para HealthMutationResultDto (aplicaÃƒÂ§ÃƒÂ£o).
impl From<crate::domain::combat::HealthMutationResultDto> for HealthMutationResultDto {
    fn from(e: crate::domain::combat::HealthMutationResultDto) -> Self {
        Self {
            combatant_id: e.combatant_id,
            old_hp: e.old_hp,
            new_hp: e.new_hp,
            hp_temp: e.hp_temp,
            old_max_hp: e.old_max_hp,
            new_max_hp: e.new_max_hp,
            wound_track_change: e.wound_track_change,
            fatigue_change: e.fatigue_change,
            conditions_changed: e.conditions_changed,
            is_defeated: e.is_defeated,
            is_critical_state: e.is_critical_state,
        }
    }
}
}

// ============================================================================
// DTOs de Log de Combate e Undo/Redo (Passo 31/50)
// ============================================================================

use crate::domain::combat::{
    CombatLogEntryDto, CombatLogEventType, UndoLastBattleActionCommand,
    UndoLastBattleActionResponse, RedoBattleActionCommand, RedoBattleActionResponse,
    AppendCustomLogNoteCommand, AppendCustomLogNoteResponse,
    ExportCombatLogMarkdownCommand, ExportCombatLogMarkdownResponse,
    UndoRedoStatus, BattleHistorySnapshot, HistoryEntry,
};

/// Tipo de evento de log de combate para o frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CombatLogEventTypeDto {
    pub value: String,
    pub label: String,
    pub icon_name: String,
}

/// Entrada de log de combate para exposição no frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CombatLogEntryDtoFrontend {
    pub id: String,
    pub timestamp: String,
    pub round: i32,
    pub turn_owner_name: String,
    pub event_type: String,
    pub summary_text: String,
    pub actor_name: String,
    pub target_names: Vec<String>,
    pub details_json: String,
    pub is_secret_gm_only: bool,
}

/// Snapshot de histórico para o frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BattleHistorySnapshotDto {
    pub battle_id: String,
    pub current_round: i32,
    pub current_turn_index: i32,
    pub captured_at: String,
    pub action_label: String,
}

/// Status de Undo/Redo para o frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UndoRedoStatusDto {
    pub can_undo: bool,
    pub can_redo: bool,
    pub pending_undo_label: Option<String>,
    pub pending_redo_label: Option<String>,
    pub history_size: usize,
}

/// Comando: desfazer última ação.
#[derive(Debug, Clone, Deserialize)]
pub struct UndoLastBattleActionCommandDto {
    pub battle_id: String,
}

/// Resposta de desfazer última ação.
#[derive(Debug, Clone, Serialize)]
pub struct UndoLastBattleActionResponseDto {
    pub state: Option<String>,
    pub can_undo: bool,
    pub can_redo: bool,
    pub undone_action_label: Option<String>,
}

/// Comando: refazer ação.
#[derive(Debug, Clone, Deserialize)]
pub struct RedoBattleActionCommandDto {
    pub battle_id: String,
}

/// Resposta de refazer ação.
#[derive(Debug, Clone, Serialize)]
pub struct RedoBattleActionResponseDto {
    pub state: Option<String>,
    pub can_undo: bool,
    pub can_redo: bool,
    pub redone_action_label: Option<String>,
}

/// Comando: adicionar nota personalizada ao log.
#[derive(Debug, Clone, Deserialize)]
pub struct AppendCustomLogNoteCommandDto {
    pub battle_id: String,
    pub message: String,
    pub is_secret_gm_only: bool,
}

/// Resposta de adicionar nota personalizada.
#[derive(Debug, Clone, Serialize)]
pub struct AppendCustomLogNoteResponseDto {
    pub entry_id: String,
    pub success: bool,
}

/// Comando: exportar log em Markdown.
#[derive(Debug, Clone, Deserialize)]
pub struct ExportCombatLogMarkdownCommandDto {
    pub battle_id: String,
}

/// Resposta de exportação de log em Markdown.
#[derive(Debug, Clone, Serialize)]
pub struct ExportCombatLogMarkdownResponseDto {
    pub markdown: String,
    pub entry_count: usize,
}

/// Conversões de domínio para DTO.
impl From<crate::domain::combat::UndoLastBattleActionCommand> for UndoLastBattleActionCommandDto {
    fn from(cmd: crate::domain::combat::UndoLastBattleActionCommand) -> Self {
        Self { battle_id: cmd.battle_id }
    }
}

impl From<crate::domain::combat::RedoBattleActionCommand> for RedoBattleActionCommandDto {
    fn from(cmd: crate::domain::combat::RedoBattleActionCommand) -> Self {
        Self { battle_id: cmd.battle_id }
    }
}

impl From<crate::domain::combat::AppendCustomLogNoteCommand> for AppendCustomLogNoteCommandDto {
    fn from(cmd: crate::domain::combat::AppendCustomLogNoteCommand) -> Self {
        Self {
            battle_id: cmd.battle_id,
            message: cmd.message,
            is_secret_gm_only: cmd.is_secret_gm_only,
        }
    }
}

impl From<crate::domain::combat::ExportCombatLogMarkdownCommand> for ExportCombatLogMarkdownCommandDto {
    fn from(cmd: crate::domain::combat::ExportCombatLogMarkdownCommand) -> Self {
        Self { battle_id: cmd.battle_id }
    }
}

impl From<crate::domain::combat::UndoLastBattleActionResponse> for UndoLastBattleActionResponseDto {
    fn from(resp: crate::domain::combat::UndoLastBattleActionResponse) -> Self {
        Self {
            state: resp.state,
            can_undo: resp.can_undo,
            can_redo: resp.can_redo,
            undone_action_label: resp.undone_action_label,
        }
    }
}

impl From<crate::domain::combat::RedoBattleActionResponse> for RedoBattleActionResponseDto {
    fn from(resp: crate::domain::combat::RedoBattleActionResponse) -> Self {
        Self {
            state: resp.state,
            can_undo: resp.can_undo,
            can_redo: resp.can_redo,
            redone_action_label: resp.redone_action_label,
        }
    }
}

impl From<crate::doma
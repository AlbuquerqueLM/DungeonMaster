// ============================================================================
// DungeonMaster — DTOs de Combate (Passo 26/50)
// Comandos e respostas serializados via serde para IPC de batalha ativa.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::combat::{
    ActiveBattleState, AddCombatantToActiveBattleCommand, Battle,
    BattleDoorStateDto, GetActiveBattleStateCommand, MoveCombatantTokenCommand,
    RemoveCombatantFromBattleCommand, ToggleBattleDoorCommand,
};

/// Comando de entrada: obter estado da batalha ativa.
#[derive(Debug, Clone, Deserialize)]
pub struct GetActiveBattleStateCommand {
    pub campaign_id: String,
}

/// Resposta de obtenção de estado da batalha ativa.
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

/// Resposta de alternância de porta.
#[derive(Debug, Clone, Serialize)]
pub struct ToggleBattleDoorResponse {
    pub wall_id: String,
    pub state: String,
}

/// Comando de entrada: adicionar combatente à batalha ativa.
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
    pub max_hp: Option<i32>,
    pub ac: Option<i32>,
    pub initiative: Option<i32>,
    pub conditions_json: Option<String>,
}

/// Resposta de adição de combatente.
#[derive(Debug, Clone, Serialize)]
pub struct AddCombatantResponse {
    pub combatant: CombatantDto,
}

/// DTO de combatente para exposição no frontend.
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
    pub max_hp: i32,
    pub ac: i32,
    pub initiative: i32,
    pub conditions_json: String,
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

/// Resposta de remoção de combatente.
#[derive(Debug, Clone, Serialize)]
pub struct RemoveCombatantResponse {
    pub combatant_id: String,
    pub success: bool,
}

/// Conversões de dominio para DTO.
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
            conditions_json: c.conditions_json,
            is_alive: c.is_alive,
            created_at: c.created_at,
            updated_at: c.updated_at,
        }
    }
}

/// Conversão de comando de aplicação para comando de domínio.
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
            max_hp: cmd.max_hp,
            ac: cmd.ac,
            initiative: cmd.initiative,
            conditions_json: cmd.conditions_json,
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

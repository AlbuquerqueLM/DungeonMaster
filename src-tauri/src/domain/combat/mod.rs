// ============================================================================
// DungeonMaster — Domínio de Combate (Passo 26/50)
// Entidades puras, Value Objects e traços de repositório para o estado
// sincronizado da batalha ativa e movimentação de tokens no tabuleiro tático.
// ============================================================================

use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

/// Status de uma batalha.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum BattleStatus {
    /// Batalha agendada, ainda não iniciada.
    Scheduled,
    /// Batalha em andamento (apenas uma por campanha).
    Active,
    /// Batalha concluída.
    Completed,
}

impl BattleStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            BattleStatus::Scheduled => "SCHEDULED",
            BattleStatus::Active => "ACTIVE",
            BattleStatus::Completed => "COMPLETED",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "SCHEDULED" => Some(BattleStatus::Scheduled),
            "ACTIVE" => Some(BattleStatus::Active),
            "COMPLETED" => Some(BattleStatus::Completed),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            BattleStatus::Scheduled => "Agendada",
            BattleStatus::Active => "Ativa",
            BattleStatus::Completed => "Concluída",
        }
    }
}

/// Facção de um combatente no tabuleiro tático.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum CombatantFaction {
    Party,
    Ally,
    Enemy,
    Neutral,
}

impl CombatantFaction {
    pub fn as_str(self) -> &'static str {
        match self {
            CombatantFaction::Party => "PARTY",
            CombatantFaction::Ally => "ALLY",
            CombatantFaction::Enemy => "ENEMY",
            CombatantFaction::Neutral => "NEUTRAL",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "PARTY" => Some(CombatantFaction::Party),
            "ALLY" => Some(CombatantFaction::Ally),
            "ENEMY" => Some(CombatantFaction::Enemy),
            "NEUTRAL" => Some(CombatantFaction::Neutral),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            CombatantFaction::Party => "Party",
            CombatantFaction::Ally => "Aliado",
            CombatantFaction::Enemy => "Inimigo",
            CombatantFaction::Neutral => "Neutro",
        }
    }
}

/// Modo de rolagem de iniciativa.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum InitiativeMode {
    /// Rola iniciativa para todos os combatentes.
    All,
    /// Rola apenas para NPCs (mantém valores de PCs).
    NpcsOnly,
    /// Reinicia a fila de iniciativa (limpa valores).
    Reset,
}

impl InitiativeMode {
    pub fn as_str(self) -> &'static str {
        match self {
            InitiativeMode::All => "ALL",
            InitiativeMode::NpcsOnly => "NPCS_ONLY",
            InitiativeMode::Reset => "RESET",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "ALL" => Some(InitiativeMode::All),
            "NPCS_ONLY" => Some(InitiativeMode::NpcsOnly),
            "RESET" => Some(InitiativeMode::Reset),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            InitiativeMode::All => "Todos",
            InitiativeMode::NpcsOnly => "Apenas NPCs",
            InitiativeMode::Reset => "Resetar",
        }
    }
}

/// Estado da ação de turno de um combatente.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TurnActionState {
    /// Turno normal, aguardando vez.
    Normal,
    /// Turno atrasado (Delay), será reposicionado quando o mestre decidir.
    Delayed,
    /// Ação preparada (Ready), aguardando gatilho.
    ReadyAction,
    /// Combatente derrotado/fora de combate.
    Defeated,
}

impl TurnActionState {
    pub fn as_str(self) -> &'static str {
        match self {
            TurnActionState::Normal => "NORMAL",
            TurnActionState::Delayed => "DELAYED",
            TurnActionState::ReadyAction => "READY_ACTION",
            TurnActionState::Defeated => "DEFEATED",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "NORMAL" => Some(TurnActionState::Normal),
            "DELAYED" => Some(TurnActionState::Delayed),
            "READY_ACTION" => Some(TurnActionState::ReadyAction),
            "DEFEATED" => Some(TurnActionState::Defeated),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            TurnActionState::Normal => "Normal",
            TurnActionState::Delayed => "Atrasado",
            TurnActionState::ReadyAction => "Ação Preparada",
            TurnActionState::Defeated => "Derrotado",
        }
    }
}

/// Resultado de rolagem de iniciativa para um combatente.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InitiativeRollResult {
    pub combatant_id: String,
    pub initiative_value: i32,
    pub roll_raw: i32,
    pub modifier: i32,
}

/// Estado de turno da batalha (rastreamento de rodada e turno atual).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CombatTurnState {
    /// Índice do combatente ativo na fila ordenada por iniciativa.
    pub current_turn_index: i32,
    /// Número da rodada atual.
    pub current_round: i32,
    /// Modo de rolagem de iniciativa usado na última rolagem.
    pub initiative_mode: String, // serialized as InitiativeMode::as_str()
    /// Timestamp de início da rodada atual.
    pub round_started_at: Option<String>,
}

/// Entidade pura de domínio: combatente de uma batalha (expandida para Passo 27/50).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Combatant {
    pub id: String,
    pub battle_id: String,
    pub name: String,
    /// Facção para anel de identificação visual (Party/Aly/Enemy/Neutral).
    pub faction: String, // serialized as CombatantFaction::as_str()
    /// Posição no grid (células).
    pub grid_x: i32,
    pub grid_y: i32,
    /// Tamanho em células (1x1, 2x2, 3x3, 4x4).
    pub width_cells: i32,
    pub height_cells: i32,
    /// Caminho do token via protocolo dm-media://.
    pub token_path: Option<String>,
    /// Pontos de vida atuais.
    pub hp: i32,
    /// Pontos de vida máximos.
    pub max_hp: i32,
    /// Classe de armadura / defesa.
    pub ac: i32,
    /// Valor total de iniciativa para ordenação da fila.
    pub initiative: i32,
    /// Bônus de iniciativa do combatente (ex: Dex + feats).
    pub initiative_bonus: i32,
    /// Valor bruto do dado rolado na última rolagem de iniciativa.
    pub initiative_roll_value: i32,
    /// Condições ativas (JSON array de strings).
    pub conditions_json: String,
    /// Estado da ação de turno (Normal, Delayed, ReadyAction, Defeated).
    pub turn_action_state: String, // serialized as TurnActionState::as_str()
    pub is_alive: bool,
    pub created_at: String,
    pub updated_at: String,
}

/// Estado de uma porta interativa durante o combate.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum BattleDoorState {
    Open,
    Closed,
}

impl BattleDoorState {
    pub fn as_str(self) -> &'static str {
        match self {
            BattleDoorState::Open => "OPEN",
            BattleDoorState::Closed => "CLOSED",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "OPEN" => Some(BattleDoorState::Open),
            "CLOSED" => Some(BattleDoorState::Closed),
            _ => None,
        }
    }

    pub fn toggle(self) -> Self {
        match self {
            BattleDoorState::Open => BattleDoorState::Closed,
            BattleDoorState::Closed => BattleDoorState::Open,
        }
    }
}

/// Entidade pura de domínio: uma batalha.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Battle {
    pub id: String,
    pub campaign_id: String,
    pub name: String,
    pub status: String, // serialized as BattleStatus::as_str()
    /// Número da rodada atual.
    pub current_round: i32,
    /// Índice do combatente ativo na fila ordenada por iniciativa.
    pub current_turn_index: i32,
    /// ID do Grid Tático associado (map_type = TACTICAL_GRID).
    pub grid_map_id: Option<String>,
    /// Combatentes serializados como JSON.
    pub combatants_json: String,
    /// Efeitos ativos serializados como JSON.
    pub active_effects_json: String,
    /// Estados de portas serializados como JSON (mapeamento wall_id -> estado).
    pub door_states_json: String,
    /// Modo de iniciativa usado na última rolagem.
    pub initiative_mode: String, // serialized as InitiativeMode::as_str()
    /// Timestamp de início da rodada atual.
    pub round_started_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Estado completo da batalha ativa, hidratado com dados do grid tático.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActiveBattleState {
    pub battle: Battle,
    /// Informações do grid tático associado (image_path, grid_config_json, fog_of_war_json).
    pub grid_map: Option<crate::domain::cartography::Map>,
    /// Lista de combatentes desserializada.
    pub combatants: Vec<Combatant>,
    /// Efeitos ativos desserializados.
    pub active_effects: Vec<crate::serde_json::Value>,
    /// Estados de portas desserializados.
    pub door_states: Vec<crate::domain::combat::BattleDoorStateDto>,
}

/// DTO de estado de porta para exposição no ActiveBattleState.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BattleDoorStateDto {
    pub wall_id: String,
    pub state: String, // serialized as BattleDoorState::as_str()
}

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
    pub state: String, // serialized as BattleDoorState::as_str()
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
    pub combatant: Combatant,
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

/// Comando de entrada: rolar iniciativa da batalha.
#[derive(Debug, Clone, Deserialize)]
pub struct RollBattleInitiativeCommand {
    pub battle_id: String,
    pub mode: String, // serialized as InitiativeMode::as_str()
}

/// Resposta de rolagem de iniciativa.
#[derive(Debug, Clone, Serialize)]
pub struct RollBattleInitiativeResponse {
    pub results: Vec<InitiativeRollResult>,
    pub current_round: i32,
    pub current_turn_index: i32,
}

/// Comando de entrada: avançar para o próximo turno.
#[derive(Debug, Clone, Deserialize)]
pub struct AdvanceCombatTurnCommand {
    pub battle_id: String,
}

/// Resposta de avanço de turno.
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

/// Resposta de definição manual de iniciativa.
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

/// Resposta de reordenação de fila.
#[derive(Debug, Clone, Serialize)]
pub struct ReorderInitiativeQueueResponse {
    pub ordered_combatant_ids: Vec<String>,
}

/// Comando de entrada: definir estado de ação de turno.
#[derive(Debug, Clone, Deserialize)]
pub struct SetCombatantTurnActionStateCommand {
    pub battle_id: String,
    pub combatant_id: String,
    pub state: String, // serialized as TurnActionState::as_str()
    pub note: Option<String>,
}

/// Resposta de definição de estado de ação.
#[derive(Debug, Clone, Serialize)]
pub struct SetCombatantTurnActionStateResponse {
    pub combatant_id: String,
    pub state: String, // serialized as TurnActionState::as_str()
}

/// DTO de entrada de fila de iniciativa para exposição no frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InitiativeQueueEntry {
    pub combatant_id: String,
    pub name: String,
    pub initiative: i32,
    pub turn_action_state: String, // serialized as TurnActionState::as_str()
    pub is_active_turn: bool,
    pub is_defeated: bool,
}

/// Módulo de domínio `combat` (marcador DDD).
pub struct CombatModule;

impl DomainModule for CombatModule {
    fn name(&self) -> &'static str {
        "combat"
    }
}

// ============================================================================
// DungeonMaster Ã¢â‚¬â€ DomÃƒÂ­nio de Combate (Passo 26/50)
// Entidades puras, Value Objects e traÃƒÂ§os de repositÃƒÂ³rio para o estado
// sincronizado da batalha ativa e movimentaÃƒÂ§ÃƒÂ£o de tokens no tabuleiro tÃƒÂ¡tico.
// ============================================================================

use crate::domain::DomainModule;
use crate::domain::cartography::{AmbientLight, ExplorationMode};
use serde::{Deserialize, Serialize};

pub mod repository;

/// Status de uma batalha.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum BattleStatus {
    /// Batalha agendada, ainda nÃƒÂ£o iniciada.
    Scheduled,
    /// Batalha em andamento (apenas uma por campanha).
    Active,
    /// Batalha concluÃƒÂ­da.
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
            BattleStatus::Completed => "ConcluÃƒÂ­da",
        }
    }
}

/// FacÃƒÂ§ÃƒÂ£o de um combatente no tabuleiro tÃƒÂ¡tico.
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
    /// Rola apenas para NPCs (mantÃƒÂ©m valores de PCs).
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

/// Estado da aÃƒÂ§ÃƒÂ£o de turno de um combatente.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TurnActionState {
    /// Turno normal, aguardando vez.
    Normal,
    /// Turno atrasado (Delay), serÃƒÂ¡ reposicionado quando o mestre decidir.
    Delayed,
    /// AÃƒÂ§ÃƒÂ£o preparada (Ready), aguardando gatilho.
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
            TurnActionState::ReadyAction => "AÃƒÂ§ÃƒÂ£o Preparada",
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
    /// ÃƒÂndice do combatente ativo na fila ordenada por iniciativa.
    pub current_turn_index: i32,
    /// NÃƒÂºmero da rodada atual.
    pub current_round: i32,
    /// Modo de rolagem de iniciativa usado na ÃƒÂºltima rolagem.
    pub initiative_mode: String, // serialized as InitiativeMode::as_str()
    /// Timestamp de inÃƒÂ­cio da rodada atual.
    pub round_started_at: Option<String>,
}

/// Entidade pura de domÃƒÂ­nio: combatente de uma batalha (expandida para Passo 27/50).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Combatant {
    pub id: String,
    pub battle_id: String,
    pub name: String,
    /// FacÃƒÂ§ÃƒÂ£o para anel de identificaÃƒÂ§ÃƒÂ£o visual (Party/Aly/Enemy/Neutral).
    pub faction: String, // serialized as CombatantFaction::as_str()
    /// PosiÃƒÂ§ÃƒÂ£o no grid (cÃƒÂ©lulas).
    pub grid_x: i32,
    pub grid_y: i32,
    /// Tamanho em cÃƒÂ©lulas (1x1, 2x2, 3x3, 4x4).
    pub width_cells: i32,
    pub height_cells: i32,
    /// Caminho do token via protocolo dm-media://.
    pub token_path: Option<String>,
    /// Pontos de vida atuais.
    pub hp: i32,
    /// Pontos de vida mÃƒÂ¡ximos.
    pub max_hp: i32,
    /// Classe de armadura / defesa.
    pub ac: i32,
    /// Valor total de iniciativa para ordenaÃƒÂ§ÃƒÂ£o da fila.
    pub initiative: i32,
    /// BÃƒÂ´nus de iniciativa do combatente (ex: Dex + feats).
    pub initiative_bonus: i32,
    /// Valor bruto do dado rolado na ÃƒÂºltima rolagem de iniciativa.
    pub initiative_roll_value: i32,
    /// CondiÃƒÂ§ÃƒÂµes ativas (JSON array de strings).
    pub conditions_json: String,
    /// Estado da aÃƒÂ§ÃƒÂ£o de turno (Normal, Delayed, ReadyAction, Defeated).
    pub turn_action_state: String, // serialized as TurnActionState::as_str()
    /// PV temporÃƒÂ¡rios (apenas ADD_2E).
    pub hp_temp: i32,
    /// ID da ficha base vinculada (opcional, para sincronizaÃ�ƒÂ§ÃƒÂ£o).
    pub sheet_id: Option<String>,
    pub is_alive: bool,
    pub created_at: String,
    pub updated_at: String,
}

impl Combatant {
    pub fn conditions(&self) -> Vec<ActiveCondition> {
        serde_json::from_str(&self.conditions_json).unwrap_or_default()
    }

    pub fn set_conditions(&mut self, conditions: Vec<ActiveCondition>) {
        self.conditions_json = serde_json::to_string(&conditions).unwrap_or_default();
    }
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

/// Entidade pura de domÃƒÂ­nio: uma batalha.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Battle {
    pub id: String,
    pub campaign_id: String,
    pub name: String,
    pub status: String, // serialized as BattleStatus::as_str()
    /// NÃƒÂºmero da rodada atual.
    pub current_round: i32,
    /// ÃƒÂndice do combatente ativo na fila ordenada por iniciativa.
    pub current_turn_index: i32,
    /// ID do Grid TÃƒÂ¡tico associado (map_type = TACTICAL_GRID).
    pub grid_map_id: Option<String>,
    /// Combatentes serializados como JSON.
    pub combatants_json: String,
    /// Efeitos ativos serializados como JSON.
    pub active_effects_json: String,
    /// Estados de portas serializados como JSON (mapeamento wall_id -> estado).
    pub door_states_json: String,
    /// Log cronológico de eventos da batalha (JSON array de CombatLogEntry).
    pub combat_log_json: String,
    /// Modo de iniciativa usado na ÃƒÂºltima rolagem.
    pub initiative_mode: String, // serialized as InitiativeMode::as_str()
    /// Timestamp de inÃƒÂ­cio da rodada atual.
    pub round_started_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Estado completo da batalha ativa, hidratado com dados do grid tÃƒÂ¡tico.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActiveBattleState {
    pub battle: Battle,
    /// InformaÃƒÂ§ÃƒÂµes do grid tÃƒÂ¡tico associado (image_path, grid_config_json, fog_of_war_json).
    pub grid_map: Option<crate::domain::cartography::Map>,
    /// Lista de combatentes desserializada.
    pub combatants: Vec<Combatant>,
    /// Efeitos ativos desserializados.
    pub active_effects: Vec<serde_json::Value>,
    /// Estados de portas desserializados.
    pub door_states: Vec<crate::domain::combat::BattleDoorStateDto>,
}

/// DTO de estado de porta para exposiÃƒÂ§ÃƒÂ£o no ActiveBattleState.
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
    pub state: String, // serialized as BattleDoorState::as_str()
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
    pub max_hp: Option<i32>,
    pub ac: Option<i32>,
    pub initiative: Option<i32>,
    pub conditions_json: Option<String>,
    pub sheet_id: Option<String>,
}

/// Resposta de adiÃƒÂ§ÃƒÂ£o de combatente.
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

/// Resposta de remoÃƒÂ§ÃƒÂ£o de combatente.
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
    pub state: String, // serialized as TurnActionState::as_str()
    pub note: Option<String>,
}

/// Resposta de definiÃƒÂ§ÃƒÂ£o de estado de aÃƒÂ§ÃƒÂ£o.
#[derive(Debug, Clone, Serialize)]
pub struct SetCombatantTurnActionStateResponse {
    pub combatant_id: String,
    pub state: String, // serialized as TurnActionState::as_str()
}

/// DTO de entrada de fila de iniciativa para exposiÃƒÂ§ÃƒÂ£o no frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InitiativeQueueEntry {
    pub combatant_id: String,
    pub name: String,
    pub initiative: i32,
    pub turn_action_state: String, // serialized as TurnActionState::as_str()
    pub is_active_turn: bool,
    pub is_defeated: bool,
}

/// Tipo de mutaÃƒÂ§ÃƒÂ£o de saÃƒÂºde/vitalidade.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum HealthMutationType {
    /// Dano comum.
    Damage,
    /// Cura.
    Heal,
    /// Pontos de vida temporÃƒÂ¡rios (apenas ADD_2E).
    TempHp,
    /// Dano crÃƒÂ­tico (valor duplicado).
    CriticalHit,
}

impl HealthMutationType {
    pub fn as_str(self) -> &'static str {
        match self {
            HealthMutationType::Damage => "DAMAGE",
            HealthMutationType::Heal => "HEAL",
            HealthMutationType::TempHp => "TEMP_HP",
            HealthMutationType::CriticalHit => "CRITICAL_HIT",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "DAMAGE" => Some(HealthMutationType::Damage),
            "HEAL" => Some(HealthMutationType::Heal),
            "TEMP_HP" => Some(HealthMutationType::TempHp),
            "CRITICAL_HIT" => Some(HealthMutationType::CriticalHit),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            HealthMutationType::Damage => "Dano",
            HealthMutationType::Heal => "Cura",
            HealthMutationType::TempHp => "PV TemporÃƒÂ¡rios",
            HealthMutationType::CriticalHit => "Dano CrÃƒÂ­tico",
        }
    }
}

/// Tipo de dano para HUNTERS_HUNTED (WoundTrack).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum DamageType {
    /// Dano contusivo (/).
    Bashing,
    /// Dano letal (X).
    Lethal,
    /// Dano agravado (*).
    Aggravated,
}

impl DamageType {
    pub fn as_str(self) -> &'static str {
        match self {
            DamageType::Bashing => "BASHING",
            DamageType::Lethal => "LETHAL",
            DamageType::Aggravated => "AGGRAVATED",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "BASHING" => Some(DamageType::Bashing),
            "LETHAL" => Some(DamageType::Lethal),
            "AGGRAVATED" => Some(DamageType::Aggravated),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            DamageType::Bashing => "Contusivo",
            DamageType::Lethal => "Letal",
            DamageType::Aggravated => "Agravado",
        }
    }
}

/// Categoria de condiÃƒÂ§ÃƒÂ£o ativa.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ConditionCategory {
    /// BÃƒÂ´nus positivo para o combatente.
    Buff,
    /// Penalidade negativa para o combatente.
    Debuff,
    /// Efeito neutro que nÃƒÂ£o ajuda nem prejudica diretamente.
    Neutral,
    /// CondiÃƒÂ§ÃƒÂ£o do sistema (ex: concentraÃƒÂ§ÃƒÂ£o, morrer aos poucos).
    SystemCondition,
}

impl ConditionCategory {
    pub fn as_str(self) -> &'static str {
        match self {
            ConditionCategory::Buff => "BUFF",
            ConditionCategory::Debuff => "DEBUFF",
            ConditionCategory::Neutral => "NEUTRAL",
            ConditionCategory::SystemCondition => "SYSTEM_CONDITION",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "BUFF" => Some(ConditionCategory::Buff),
            "DEBUFF" => Some(ConditionCategory::Debuff),
            "NEUTRAL" => Some(ConditionCategory::Neutral),
            "SYSTEM_CONDITION" => Some(ConditionCategory::SystemCondition),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            ConditionCategory::Buff => "BenefÃƒÂ­cio",
            ConditionCategory::Debuff => "Debuff",
            ConditionCategory::Neutral => "Neutro",
            ConditionCategory::SystemCondition => "CondiÃƒÂ§ÃƒÂ£o do Sistema",
        }
    }
}

/// Tipo de duraÃƒÂ§ÃƒÂ£o de uma condiÃƒÂ§ÃƒÂ£o.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ConditionDurationType {
    /// Dura atÃƒÂ© ser removida manualmente.
    Infinite,
    /// Dura X rodadas completas (todos os combatentes passam).
    Rounds,
    /// Dura X turnos individuais deste combatente.
    Turns,
}

impl ConditionDurationType {
    pub fn as_str(self) -> &'static str {
        match self {
            ConditionDurationType::Infinite => "INFINITE",
            ConditionDurationType::Rounds => "ROUNDS",
            ConditionDurationType::Turns => "TURNS",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "INFINITE" => Some(ConditionDurationType::Infinite),
            "ROUNDS" => Some(ConditionDurationType::Rounds),
            "TURNS" => Some(ConditionDurationType::Turns),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            ConditionDurationType::Infinite => "Infinito",
            ConditionDurationType::Rounds => "Rodadas",
            ConditionDurationType::Turns => "Turnos",
        }
    }
}

/// Momento no turno em que o tick da condiÃƒÂ§ÃƒÂ£o ÃƒÂ© processado.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ConditionTickTiming {
    /// No inÃƒÂ­cio do turno do alvo.
    StartOfTargetTurn,
    /// No final do turno do alvo.
    EndOfTargetTurn,
    /// No inÃƒÂ­cio do turno do conjurador/fonte.
    StartOfCasterTurn,
}

impl ConditionTickTiming {
    pub fn as_str(self) -> &'static str {
        match self {
            ConditionTickTiming::StartOfTargetTurn => "START_OF_TARGET_TURN",
            ConditionTickTiming::EndOfTargetTurn => "END_OF_TARGET_TURN",
            ConditionTickTiming::StartOfCasterTurn => "START_OF_CASTER_TURN",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "START_OF_TARGET_TURN" => Some(ConditionTickTiming::StartOfTargetTurn),
            "END_OF_TARGET_TURN" => Some(ConditionTickTiming::EndOfTargetTurn),
            "START_OF_CASTER_TURN" => Some(ConditionTickTiming::StartOfCasterTurn),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            ConditionTickTiming::StartOfTargetTurn => "InÃƒÂ­cio do Turno do Alvo",
            ConditionTickTiming::EndOfTargetTurn => "Fim do Turno do Alvo",
            ConditionTickTiming::StartOfCasterTurn => "InÃƒÂ­cio do Turno do Conjurador",
        }
    }
}

/// Alerta de condiÃƒÂ§ÃƒÂ£o expirada automaticamente.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExpiredConditionAlert {
    pub combatant_id: String,
    pub condition_id: String,
    pub condition_name: String,
}

/// Alerta de efeito recorrente disparado.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecurringEffectAlert {
    pub combatant_id: String,
    pub condition_id: String,
    pub condition_name: String,
    pub trigger_description: String,
}

/// Resultado da transiÃƒÂ§ÃƒÂ£o de turno com processamento de condiÃƒÂ§ÃƒÂµes.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TurnTransitionResult {
    pub current_turn_index: i32,
    pub current_round: i32,
    pub active_combatant_id: Option<String>,
    pub expired_conditions: Vec<ExpiredConditionAlert>,
    pub triggered_effects: Vec<RecurringEffectAlert>,
}

/// Alvo para aplicaÃƒÂ§ÃƒÂ£o de condiÃƒÂ§ÃƒÂ£o.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConditionTarget {
    pub combatant_id: String,
    pub condition_payload: ConditionPayload,
}

/// Payload para criaÃƒÂ§ÃƒÂ£o de uma condiÃƒÂ§ÃƒÂ£o.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConditionPayload {
    pub name: String,
    pub icon_name: String,
    pub color_hex: String,
    pub category: String, // serialized as ConditionCategory::as_str()
    pub description: String,
    pub mechanical_effect_summary: String,
    pub duration_type: String, // serialized as ConditionDurationType::as_str()
    pub duration_value: Option<i32>,
    pub tick_timing: String, // serialized as ConditionTickTiming::as_str()
    pub source_combatant_id: Option<String>,
    pub recurring_trigger: Option<String>,
}

/// Resultado da aplicaÃƒÂ§ÃƒÂ£o de condiÃƒÂ§ÃƒÂ£o a um combatente.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConditionApplicationResult {
    pub combatant_id: String,
    pub condition_id: String,
    pub success: bool,
}

/// Entidade pura de domÃ­nio: condiÃ§Ã£o ativa em um combatente.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActiveCondition {
    pub id: String,
    pub combatant_id: String,
    pub name: String,
    pub icon_name: String,
    pub color_hex: String,
    pub category: String,
    pub description: String,
    pub mechanical_effect_summary: String,
    pub duration_type: String,
    pub remaining_duration: Option<i32>,
    pub tick_timing: String,
    pub source_combatant_id: Option<String>,
    pub recurring_trigger: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Comando de entrada: aplicar condiÃƒÂ§ÃƒÂ£o a mÃƒÂºltiplos combatentes.
#[derive(Debug, Clone, Deserialize)]
pub struct ApplyConditionToCombatantsCommand {
    pub battle_id: String,
    pub targets: Vec<ConditionTarget>,
}

/// Resposta de aplicaÃƒÂ§ÃƒÂ£o de condiÃƒÂ§ÃƒÂµes.
#[derive(Debug, Clone, Serialize)]
pub struct ApplyConditionToCombatantsResponse {
    pub results: Vec<ConditionApplicationResult>,
}

/// Comando de entrada: atualizar duraÃƒÂ§ÃƒÂ£o de uma condiÃƒÂ§ÃƒÂ£o.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateCombatantConditionCommand {
    pub battle_id: String,
    pub combatant_id: String,
    pub condition_id: String,
    pub new_duration: Option<i32>,
}

/// Resposta de atualizaÃƒÂ§ÃƒÂ£o de condiÃƒÂ§ÃƒÂ£o.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateCombatantConditionResponse {
    pub condition_id: String,
    pub success: bool,
}

/// Comando de entrada: remover condiÃƒÂ§ÃƒÂ£o de um combatente.
#[derive(Debug, Clone, Deserialize)]
pub struct RemoveCombatantConditionCommand {
    pub battle_id: String,
    pub combatant_id: String,
    pub condition_id: String,
}

/// Resposta de remoÃƒÂ§ÃƒÂ£o de condiÃƒÂ§ÃƒÂ£o.
#[derive(Debug, Clone, Serialize)]
pub struct RemoveCombatantConditionResponse {
    pub condition_id: String,
    pub success: bool,
}

/// Preset de condiÃƒÂ§ÃƒÂ£o prÃƒÂ©-configurada.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConditionPreset {
    pub id: String,
    pub name: String,
    pub icon_name: String,
    pub color_hex: String,
    pub category: String, // serialized as ConditionCategory::as_str()
    pub description: String,
    pub mechanical_effect_summary: String,
    pub duration_type: String, // serialized as ConditionDurationType::as_str()
    pub default_duration: Option<i32>,
    pub tick_timing: String, // serialized as ConditionTickTiming::as_str()
    pub recurring_trigger: Option<String>,
    pub system_type: Option<String>, // None = todos os sistemas
}

/// Tipo de segmento de parede para Fog of War (Passo 23/50).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum WallType {
    /// Parede sÃƒÂ³lida Ã¢â‚¬â€ bloqueia visÃƒÂ£o e iluminaÃƒÂ§ÃƒÂ£o completamente.
    SolidWall,
    /// Porta Ã¢â‚¬â€ pode ser aberta, fechada ou trancada.
    Door,
    /// Grade / janela / gradeamento Ã¢â‚¬â€ permite visÃƒÂ£o parcial, bloqueia movimento.
    WindowOrGrate,
    /// Parede de terreno (rocha, ÃƒÂ¡rvore, etc.) Ã¢â‚¬â€ bloqueia visÃƒÂ£o mas pode nÃƒÂ£o bloquear tudo.
    TerrainWall,
}

impl WallType {
    pub fn as_str(self) -> &'static str {
        match self {
            WallType::SolidWall => "SOLID_WALL",
            WallType::Door => "DOOR",
            WallType::WindowOrGrate => "WINDOW_OR_GRATE",
            WallType::TerrainWall => "TERRAIN_WALL",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "SOLID_WALL" => Some(WallType::SolidWall),
            "DOOR" => Some(WallType::Door),
            "WINDOW_OR_GRATE" => Some(WallType::WindowOrGrate),
            "TERRAIN_WALL" => Some(WallType::TerrainWall),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            WallType::SolidWall => "Parede SÃƒÂ³lida",
            WallType::Door => "Porta",
            WallType::WindowOrGrate => "Janela / Grade",
            WallType::TerrainWall => "Parede de Terreno",
        }
    }

    /// Se este tipo de parede bloqueia completamente a visÃƒÂ£o (opaca).
    pub fn is_opaque(self) -> bool {
        matches!(self, WallType::SolidWall | WallType::TerrainWall)
    }

    /// Se este tipo de parede bloqueia completamente a luz.
    pub fn blocks_light(self) -> bool {
        matches!(self, WallType::SolidWall | WallType::Door)
    }
}

/// Estado de uma porta no grid tÃƒÂ¡tico.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum DoorState {
    Closed,
    Open,
    Locked,
}

impl DoorState {
    pub fn as_str(self) -> &'static str {
        match self {
            DoorState::Closed => "CLOSED",
            DoorState::Open => "OPEN",
            DoorState::Locked => "LOCKED",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "CLOSED" => Some(DoorState::Closed),
            "OPEN" => Some(DoorState::Open),
            "LOCKED" => Some(DoorState::Locked),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            DoorState::Closed => "Fechada",
            DoorState::Open => "Aberta",
            DoorState::Locked => "Trancada",
        }
    }

    /// Se a porta aberta permite passagem de visÃƒÂ£o.
    pub fn is_open(self) -> bool {
        matches!(self, DoorState::Open)
    }
}

/// Modo de propagaÃƒÂ§ÃƒÂ£o de luz de uma fonte luminosa.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LightTransportMode {
    /// Luz brilha igualmente em todas as direÃƒÂ§ÃƒÂµes atÃƒÂ© o raio.
    Omnidirectional,
    /// Luz em cone (spotlight) com ÃƒÂ¢ngulo de abertura.
    Cone,
    /// Luz em linha (feixe).
    Ray,
}

impl LightTransportMode {
    pub fn as_str(self) -> &'static str {
        match self {
            LightTransportMode::Omnidirectional => "OMNIDIRECTIONAL",
            LightTransportMode::Cone => "CONE",
            LightTransportMode::Ray => "RAY",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "OMNIDIRECTIONAL" => Some(LightTransportMode::Omnidirectional),
            "CONE" => Some(LightTransportMode::Cone),
            "RAY" => Some(LightTransportMode::Ray),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            LightTransportMode::Omnidirectional => "Todas as direÃƒÂ§ÃƒÂµes",
            LightTransportMode::Cone => "Cone (spotlight)",
            LightTransportMode::Ray => "Feixe (linha)",
        }
    }
}

/// Modo de animaÃƒÂ§ÃƒÂ£o de uma fonte de luz.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LightAnimation {
    None,
    Flicker,       // vela / tocha
    Pulse,         // luz mÃƒÂ¡gica constante
    Strobe,        // alarme / luz de emergÃƒÂªncia
}

impl LightAnimation {
    pub fn as_str(self) -> &'static str {
        match self {
            LightAnimation::None => "NONE",
            LightAnimation::Flicker => "FLICKER",
            LightAnimation::Pulse => "PULSE",
            LightAnimation::Strobe => "STROBE",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "NONE" => Some(LightAnimation::None),
            "FLICKER" => Some(LightAnimation::Flicker),
            "PULSE" => Some(LightAnimation::Pulse),
            "STROBE" => Some(LightAnimation::Strobe),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            LightAnimation::None => "EstÃƒÂ¡tica",
            LightAnimation::Flicker => "Cintilante",
            LightAnimation::Pulse => "Pulsante",
            LightAnimation::Strobe => "EstroboscÃƒÂ³pica",
        }
    }
}

/// Segmento de parede vetorial (aresta entre dois vÃƒÂ©rtices).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WallSegment {
    pub id: String,
    pub map_id: String,
    /// Tipo de parede (sÃƒÂ³lida, porta, janela, terreno).
    pub wall_type: String, // serialized as WallType::as_str()
    /// Estado da porta (aplica-se apenas se wall_type = DOOR).
    pub door_state: Option<String>, // serialized as DoorState::as_str()
    /// VÃƒÂ©rtice inicial (coordenadas em pixels da imagem do grid).
    pub x1: f64,
    pub y1: f64,
    /// VÃƒÂ©rtice final.
    pub x2: f64,
    pub y2: f64,
    /// Espessura da parede em pixels (para renderizaÃƒÂ§ÃƒÂ£o e colisÃƒÂ£o).
    pub thickness_px: f64,
    /// Se o segmento ÃƒÂ© ativo (bloqueia visÃƒÂ£o/luz).
    pub is_active: bool,
    /// Nota do GM sobre este segmento.
    pub gm_notes: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Fonte de luz dinÃƒÂ¢mica no grid tÃƒÂ¡tico.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LightSource {
    pub id: String,
    pub map_id: String,
    /// Nome descritivo (ex: "Tocha do GuardiÃƒÂ£o", "Lanterna do Grupo").
    pub name: String,
    /// PosiÃƒÂ§ÃƒÂ£o da fonte (coordenadas em pixels da imagem do grid).
    pub x: f64,
    pub y: f64,
    /// Modo de propagaÃƒÂ§ÃƒÂ£o da luz.
    pub transport_mode: String, // serialized as LightTransportMode::as_str()
    /// Raio de luz brilhante (em pixels).
    pub bright_radius_px: f64,
    /// Raio de penumbra / luz fraca (em pixels, >= bright_radius_px).
    pub dim_radius_px: f64,
    /// Cor da luz em hex (ex: "#FFD700").
    pub color: String,
    /// Intensidade da luz brilhante (0.0 a 1.0).
    pub bright_intensity: f64,
    /// Intensidade da penumbra (0.0 a 1.0).
    pub dim_intensity: f64,
    /// Ãƒâ€šngulo de abertura do cone (graus), apenas para CONE.
    pub cone_angle_deg: Option<f64>,
    /// DireÃƒÂ§ÃƒÂ£o do cone em graus, apenas para CONE/RAY.
    pub cone_direction_deg: Option<f64>,
    /// Modo de animaÃƒÂ§ÃƒÂ£o.
    pub animation: String, // serialized as LightAnimation::as_str()
    /// Velocidade da animaÃƒÂ§ÃƒÂ£o (ciclos por segundo).
    pub animation_speed: f64,
    /// Se a fonte de luz estÃƒÂ¡ ativa.
    pub is_active: bool,
    /// ID do token/NPC que carrega esta luz (opcional).
    pub carrier_token_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// ConfiguraÃƒÂ§ÃƒÂ£o de Fog of War para um grid tÃƒÂ¡tico (armazenada em fog_of_war_json).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FogOfWarConfig {
    /// Modo de exploraÃƒÂ§ÃƒÂ£o do grid.
    pub exploration_mode: String, // serialized as ExplorationMode::as_str()
    /// IluminaÃƒÂ§ÃƒÂ£o ambiente base.
    pub ambient_light: String, // serialized as AmbientLight::as_str()
    /// Raio de visÃƒÂ£o padrÃƒÂ£o dos tokens (em pixels, 0 = iluminaÃƒÂ§ÃƒÂ£o apenas por fontes).
    pub default_vision_radius_px: f64,
    /// Se tokens emitem prÃƒÂ³pria luz (visÃƒÂ£o prÃƒÂ³pria).
    pub tokens_emit_light: bool,
    /// Se sÃƒÂ³ o GM vÃƒÂª o mapa completo (players veem apenas ÃƒÂ¡rea explorada).
    pub gm_only_full_vision: bool,
    /// Cor da nÃƒÂ©voa nÃƒÂ£o explorada (hex).
    pub unexplored_color: String,
    /// Cor da nÃƒÂ©voa explorada mas nÃƒÂ£o visÃƒÂ­vel (hex).
    pub explored_color: String,
    /// Opacidade da nÃƒÂ©voa (0.0 a 1.0).
    pub fog_opacity: f64,
    /// Segmentos de parede configurados neste grid.
    pub wall_segments: Vec<WallSegment>,
    /// Fontes de luz configuradas neste grid.
    pub light_sources: Vec<LightSource>,
}

impl Default for FogOfWarConfig {
    fn default() -> Self {
        Self {
            exploration_mode: ExplorationMode::FogOfWar.as_str().to_string(),
            ambient_light: AmbientLight::DimTwilight.as_str().to_string(),
            default_vision_radius_px: 0.0,
            tokens_emit_light: false,
            gm_only_full_vision: true,
            unexplored_color: "#000000".to_string(),
            explored_color: "#2a2a2a".to_string(),
            fog_opacity: 0.85,
            wall_segments: Vec::new(),
            light_sources: Vec::new(),
        }
    }
}

/// Comando de entrada: atualiza fog_of_war_json com paredes e luzes.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateGridFogAndLightingCommand {
    pub map_id: String,
    pub fog_of_war_json: String,
}

/// Comando de entrada: cria segmento de parede.
#[derive(Debug, Clone, Deserialize)]
pub struct CreateWallSegmentCommand {
    pub map_id: String,
    pub wall_type: String,
    pub door_state: Option<String>,
    pub x1: f64,
    pub y1: f64,
    pub x2: f64,
    pub y2: f64,
    pub thickness_px: Option<f64>,
    pub is_active: Option<bool>,
    pub gm_notes: Option<String>,
}

/// Comando de entrada: atualiza segmento de parede.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateWallSegmentCommand {
    pub id: String,
    pub wall_type: Option<String>,
    pub door_state: Option<String>,
    pub x1: Option<f64>,
    pub y1: Option<f64>,
    pub x2: Option<f64>,
    pub y2: Option<f64>,
    pub thickness_px: Option<f64>,
    pub is_active: Option<bool>,
    pub gm_notes: Option<String>,
}

/// Comando de entrada: exclui segmento de parede.
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteWallSegmentCommand {
    pub id: String,
}

/// Comando de entrada: lista segmentos de parede de um grid.
#[derive(Debug, Clone, Deserialize)]
pub struct ListWallSegmentsCommand {
    pub map_id: String,
}

/// Resposta de listagem de segmentos de parede.
#[derive(Debug, Clone, Serialize)]
pub struct ListWallSegmentsResponse {
    pub walls: Vec<WallSegment>,
}

/// Comando de entrada: cria fonte de luz.
#[derive(Debug, Clone, Deserialize)]
pub struct CreateLightSourceCommand {
    pub map_id: String,
    pub name: String,
    pub x: f64,
    pub y: f64,
    pub transport_mode: String,
    pub bright_radius_px: f64,
    pub dim_radius_px: f64,
    pub color: String,
    pub bright_intensity: Option<f64>,
    pub dim_intensity: Option<f64>,
    pub cone_angle_deg: Option<f64>,
    pub cone_direction_deg: Option<f64>,
    pub animation: Option<String>,
    pub animation_speed: Option<f64>,
    pub is_active: Option<bool>,
    pub carrier_token_id: Option<String>,
}

/// Comando de entrada: atualiza fonte de luz.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateLightSourceCommand {
    pub id: String,
    pub name: Option<String>,
    pub x: Option<f64>,
    pub y: Option<f64>,
    pub transport_mode: Option<String>,
    pub bright_radius_px: Option<f64>,
    pub dim_radius_px: Option<f64>,
    pub color: Option<String>,
    pub bright_intensity: Option<f64>,
    pub dim_intensity: Option<f64>,
    pub cone_angle_deg: Option<f64>,
    pub cone_direction_deg: Option<f64>,
    pub animation: Option<String>,
    pub animation_speed: Option<f64>,
    pub is_active: Option<bool>,
    pub carrier_token_id: Option<String>,
}

/// Comando de entrada: exclui fonte de luz.
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteLightSourceCommand {
    pub id: String,
}

/// Comando de entrada: lista fontes de luz de um grid.
#[derive(Debug, Clone, Deserialize)]
pub struct ListLightSourcesCommand {
    pub map_id: String,
}

/// Resposta de listagem de fontes de luz.
#[derive(Debug, Clone, Serialize)]
pub struct ListLightSourcesResponse {
    pub lights: Vec<LightSource>,
}

/// Resposta de atualizaÃƒÂ§ÃƒÂ£o de fog e iluminaÃƒÂ§ÃƒÂ£o.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateGridFogAndLightingResponse {
    pub map_id: String,
}

/// MÃƒÂ³dulo de domÃƒÂ­nio `combat` (marcador DDD).
pub struct CombatModule;

impl DomainModule for CombatModule {
    fn name(&self) -> &'static str {
        "combat"
    }
}

/// Tipo de evento no log cronológico de combate.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum CombatLogEventType {
    InitiativeRolled,
    TurnAdvanced,
    RoundStarted,
    TokenMoved,
    DamageApplied,
    HealApplied,
    ConditionAdded,
    ConditionExpired,
    PropSpawned,
    DoorToggled,
    CustomNote,
    UndoExecuted,
}

impl CombatLogEventType {
    pub fn as_str(self) -> &'static str {
        match self {
            CombatLogEventType::InitiativeRolled => "INITIATIVE_ROLLED",
            CombatLogEventType::TurnAdvanced => "TURN_ADVANCED",
            CombatLogEventType::RoundStarted => "ROUND_STARTED",
            CombatLogEventType::TokenMoved => "TOKEN_MOVED",
            CombatLogEventType::DamageApplied => "DAMAGE_APPLIED",
            CombatLogEventType::HealApplied => "HEAL_APPLIED",
            CombatLogEventType::ConditionAdded => "CONDITION_ADDED",
            CombatLogEventType::ConditionExpired => "CONDITION_EXPIRED",
            CombatLogEventType::PropSpawned => "PROP_SPAWNED",
            CombatLogEventType::DoorToggled => "DOOR_TOGGLED",
            CombatLogEventType::CustomNote => "CUSTOM_NOTE",
            CombatLogEventType::UndoExecuted => "UNDO_EXECUTED",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "INITIATIVE_ROLLED" => Some(CombatLogEventType::InitiativeRolled),
            "TURN_ADVANCED" => Some(CombatLogEventType::TurnAdvanced),
            "ROUND_STARTED" => Some(CombatLogEventType::RoundStarted),
            "TOKEN_MOVED" => Some(CombatLogEventType::TokenMoved),
            "DAMAGE_APPLIED" => Some(CombatLogEventType::DamageApplied),
            "HEAL_APPLIED" => Some(CombatLogEventType::HealApplied),
            "CONDITION_ADDED" => Some(CombatLogEventType::ConditionAdded),
            "CONDITION_EXPIRED" => Some(CombatLogEventType::ConditionExpired),
            "PROP_SPAWNED" => Some(CombatLogEventType::PropSpawned),
            "DOOR_TOGGLED" => Some(CombatLogEventType::DoorToggled),
            "CUSTOM_NOTE" => Some(CombatLogEventType::CustomNote),
            "UNDO_EXECUTED" => Some(CombatLogEventType::UndoExecuted),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            CombatLogEventType::InitiativeRolled => "Iniciativa rolada",
            CombatLogEventType::TurnAdvanced => "Turno avançado",
            CombatLogEventType::RoundStarted => "Rodada iniciada",
            CombatLogEventType::TokenMoved => "Token movido",
            CombatLogEventType::DamageApplied => "Dano aplicado",
            CombatLogEventType::HealApplied => "Cura aplicada",
            CombatLogEventType::ConditionAdded => "Condição adicionada",
            CombatLogEventType::ConditionExpired => "Condição expirada",
            CombatLogEventType::PropSpawned => "Objeto spawnado",
            CombatLogEventType::DoorToggled => "Porta alternada",
            CombatLogEventType::CustomNote => "Nota do mestre",
            CombatLogEventType::UndoExecuted => "Ação desfeita",
        }
    }

    pub fn icon_name(self) -> &'static str {
        match self {
            CombatLogEventType::InitiativeRolled => "game-icons:dice",
            CombatLogEventType::TurnAdvanced => "game-icons:turn",
            CombatLogEventType::RoundStarted => "game-icons:sun",
            CombatLogEventType::TokenMoved => "game-icons:move",
            CombatLogEventType::DamageApplied => "game-icons:sword",
            CombatLogEventType::HealApplied => "game-icons:potion",
            CombatLogEventType::ConditionAdded => "game-icons:medal",
            CombatLogEventType::ConditionExpired => "game-icons:clock",
            CombatLogEventType::PropSpawned => "game-icons:chest",
            CombatLogEventType::DoorToggled => "game-icons:door",
            CombatLogEventType::CustomNote => "game-icons:note",
            CombatLogEventType::UndoExecuted => "game-icons:undo",
        }
    }
}

/// Entrada de log cronológico de combate.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CombatLogEntry {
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

/// DTO de entrada de log para exposição no frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CombatLogEntryDto {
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

/// Snapshot leve do estado da batalha (Memento para Undo/Redo).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BattleHistorySnapshot {
    pub battle_id: String,
    pub combatants_json: String,
    pub current_round: i32,
    pub current_turn_index: i32,
    pub board_props_json: Option<String>,
    pub fog_of_war_json: Option<String>,
    pub captured_at: String,
    pub action_label: String,
}

/// Entrada na pilha de histórico (snapshot + rótulo da ação).
#[derive(Debug, Clone)]
pub struct HistoryEntry {
    pub snapshot: BattleHistorySnapshot,
    pub action_label: String,
    pub undone: bool,
}

/// Resultado de operação de Undo/Redo.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UndoRedoResult {
    pub state: Option<String>,
    pub can_undo: bool,
    pub can_redo: bool,
    pub undone_action_label: Option<String>,
    pub redone_action_label: Option<String>,
}

/// Status de Undo/Redo para exposição no frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UndoRedoStatus {
    pub can_undo: bool,
    pub can_redo: bool,
    pub pending_undo_label: Option<String>,
    pub pending_redo_label: Option<String>,
    pub history_size: usize,
}

/// Comando: aplicar delta de saúde a combatentes.
#[derive(Debug, Clone, Deserialize)]
pub struct ApplyCombatantHealthDeltaCommand {
    pub battle_id: String,
    pub payload: HealthMutationPayload,
}

/// Payload de mutação de saúde.
#[derive(Debug, Clone, Deserialize)]
pub struct HealthMutationPayload {
    pub mutation_type: String,
    pub damage_type: Option<String>,
    pub combatant_ids: Vec<String>,
    pub amount: i32,
    pub is_critical: bool,
}

/// Resultado de mutação de saúde por combatente.
#[derive(Debug, Clone, Serialize)]
pub struct HealthMutationResultDto {
    pub combatant_id: String,
    pub old_hp: i32,
    pub new_hp: i32,
    pub hp_temp: i32,
    pub old_max_hp: i32,
    pub new_max_hp: i32,
    pub wound_track_change: Option<String>,
    pub fatigue_change: Option<String>,
    pub conditions_changed: Option<Vec<String>>,
    pub is_defeated: bool,
    pub is_critical_state: bool,
}

/// Resposta de aplicação de delta de saúde.
#[derive(Debug, Clone, Serialize)]
pub struct ApplyCombatantHealthDeltaResponse {
    pub results: Vec<HealthMutationResultDto>,
}

/// Comando: desfazer última ação da batalha.
#[derive(Debug, Clone, Deserialize)]
pub struct UndoLastBattleActionCommand {
    pub battle_id: String,
}

/// Resposta de desfazer última ação.
#[derive(Debug, Clone, Serialize)]
pub struct UndoLastBattleActionResponse {
    pub state: Option<String>,
    pub can_undo: bool,
    pub can_redo: bool,
    pub undone_action_label: Option<String>,
}

/// Comando: refazer ação desfeita.
#[derive(Debug, Clone, Deserialize)]
pub struct RedoBattleActionCommand {
    pub battle_id: String,
}

/// Resposta de refazer ação.
#[derive(Debug, Clone, Serialize)]
pub struct RedoBattleActionResponse {
    pub state: Option<String>,
    pub can_undo: bool,
    pub can_redo: bool,
    pub redone_action_label: Option<String>,
}

/// Comando: adicionar nota personalizada ao log de combate.
#[derive(Debug, Clone, Deserialize)]
pub struct AppendCustomLogNoteCommand {
    pub battle_id: String,
    pub message: String,
    pub is_secret_gm_only: bool,
}

/// Resposta de adicionar nota personalizada.
#[derive(Debug, Clone, Serialize)]
pub struct AppendCustomLogNoteResponse {
    pub entry_id: String,
    pub success: bool,
}

/// Comando: exportar log de combate em Markdown.
#[derive(Debug, Clone, Deserialize)]
pub struct ExportCombatLogMarkdownCommand {
    pub battle_id: String,
}

/// Resposta de exportação de log em Markdown.
#[derive(Debug, Clone, Serialize)]
pub struct ExportCombatLogMarkdownResponse {
    pub markdown: String,
    pub entry_count: usize,
}

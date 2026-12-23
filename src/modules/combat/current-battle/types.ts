/* ============================================================================
   DungeonMaster — Tipos de Batalha Atual (Passo 26/50)
   Contratos TypeScript espelhando o backend Rust para o tabuleiro tático
   interativo da batalha ativa.
   ============================================================================ */

/* --------------------------------------------------------------------------  
   Status de batalha.
   -------------------------------------------------------------------------- */

export type BattleStatus = 'SCHEDULED' | 'ACTIVE' | 'COMPLETED';

export const BATTLE_STATUSES: Record<BattleStatus, { label: string }> = {
  SCHEDULED: { label: 'Agendada' },
  ACTIVE: { label: 'Ativa' },
  COMPLETED: { label: 'Concluída' },
};

/* --------------------------------------------------------------------------  
   Facção de combatente.
   -------------------------------------------------------------------------- */

export type CombatantFaction = 'PARTY' | 'ALLY' | 'ENEMY' | 'NEUTRAL';

export const COMBATANT_FACTIONS: Record<CombatantFaction, { label: string; color: string }> = {
  PARTY: { label: 'Party', color: '#D4AF37' }, // Dourado
  ALLY: { label: 'Aliado', color: '#4A90E2' }, // Azul
  ENEMY: { label: 'Inimigo', color: '#DC2626' }, // Carmesim
  NEUTRAL: { label: 'Neutro', color: '#D97706' }, // Âmbar
};

/* --------------------------------------------------------------------------  
   Estado de porta interativa.
   -------------------------------------------------------------------------- */

export type BattleDoorState = 'OPEN' | 'CLOSED';

/* --------------------------------------------------------------------------  
   Estado de ação de turno do combatente.
   -------------------------------------------------------------------------- */

export type TurnActionState = 'NORMAL' | 'DELAYED' | 'READY_ACTION' | 'DEFEATED';

export const TURN_ACTION_STATES: Record<TurnActionState, { label: string; color: string }> = {
  NORMAL: { label: 'Normal', color: '#D4AF37' }, // Dourado
  DELAYED: { label: 'Atrasado', color: '#D97706' }, // Âmbar
  READY_ACTION: { label: 'Ação Preparada', color: '#4A90E2' }, // Azul
  DEFEATED: { label: 'Derrotado', color: '#DC2626' }, // Carmesim
};

/* --------------------------------------------------------------------------  
   Modo de rolagem de iniciativa.
   -------------------------------------------------------------------------- */

export type InitiativeMode = 'ALL' | 'NPCS_ONLY' | 'RESET';

export const INITIATIVE_MODES: Record<InitiativeMode, { label: string }> = {
  ALL: { label: 'Todos' },
  NPCS_ONLY: { label: 'Apenas NPCs' },
  RESET: { label: 'Resetar' },
};

/* --------------------------------------------------------------------------  
   Resultado de rolagem de iniciativa.
   -------------------------------------------------------------------------- */

export interface InitiativeRollResultDto {
  combatant_id: string;
  initiative_value: number;
  roll_raw: number;
  modifier: number;
}

/* --------------------------------------------------------------------------  
   Entrada na fila de iniciativa.
   -------------------------------------------------------------------------- */

export interface InitiativeQueueEntryDto {
  combatant_id: string;
  name: string;
  initiative: number;
  turn_action_state: TurnActionState;
  is_active_turn: boolean;
  is_defeated: boolean;
}

/* --------------------------------------------------------------------------  
   Estado de turno da batalha.
   -------------------------------------------------------------------------- */

export interface CombatTurnState {
  current_turn_index: number;
  current_round: number;
  initiative_mode: InitiativeMode;
  round_started_at: string | null;
}

/* --------------------------------------------------------------------------  
   Estado de turno da batalha.
   -------------------------------------------------------------------------- */

export interface CombatTurnState {
  current_turn_index: number;
  current_round: number;
  initiative_mode: InitiativeMode;
  round_started_at: string | null;
}

/* --------------------------------------------------------------------------  
   Combatente (expandido com campos de iniciativa e saúde).
   -------------------------------------------------------------------------- */

export interface Combatant {
  id: string;
  battle_id: string;
  name: string;
  faction: CombatantFaction;
  grid_x: number;
  grid_y: number;
  width_cells: number;
  height_cells: number;
  token_path: string | null;
  hp: number;
  hp_temp: number;
  max_hp: number;
  ac: number;
  initiative: number;
  initiative_bonus: number;
  initiative_roll_value: number;
  conditions_json: string;
  conditions: ActiveCondition[];
  turn_action_state: TurnActionState;
  sheet_id: string | null;
  is_alive: boolean;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Batalha (expandido com campos de turno).
   -------------------------------------------------------------------------- */

export interface Battle {
  id: string;
  campaign_id: string;
  name: string;
  status: BattleStatus;
  current_round: number;
  current_turn_index: number;
  grid_map_id: string | null;
  combatants_json: string;
  active_effects_json: string;
  door_states_json: string;
  combat_log_json: string;
  initiative_mode: InitiativeMode;
  round_started_at: string | null;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Re-exporta WorldMap do mundo de cartografia (alias para evitar conflito).
   -------------------------------------------------------------------------- */

export type WorldMap = import('../../worldbuilding/world-map/types').Map;

/* --------------------------------------------------------------------------  
   Estado de porta para exposição no frontend.
   -------------------------------------------------------------------------- */

export interface BattleDoorStateDto {
  wall_id: string;
  state: BattleDoorState;
}

/* --------------------------------------------------------------------------  
   Estado completo da batalha ativa.
   -------------------------------------------------------------------------- */

export interface ActiveBattleState {
  battle: Battle;
  grid_map: WorldMap | null;
  combatants: Combatant[];
  active_effects: Record<string, unknown>[];
  door_states: BattleDoorStateDto[];
}

/* --------------------------------------------------------------------------  
   Comandos de entrada via IPC.
   -------------------------------------------------------------------------- */

export interface GetActiveBattleStateCommand {
  campaign_id: string;
}

export interface GetActiveBattleStateResponse {
  state: ActiveBattleState;
}

export interface MoveCombatantTokenCommand {
  battle_id: string;
  combatant_id: string;
  target_grid_x: number;
  target_grid_y: number;
  force_teleport?: boolean;
}

export interface MoveCombatantTokenResponse {
  combatant_id: string;
  grid_x: number;
  grid_y: number;
}

export interface ToggleBattleDoorCommand {
  battle_id: string;
  door_wall_id: string;
}

export interface ToggleBattleDoorResponse {
  wall_id: string;
  state: BattleDoorState;
}

export interface RollBattleInitiativeCommand {
  battle_id: string;
  mode: InitiativeMode;
}

export interface RollBattleInitiativeResponse {
  results: InitiativeRollResultDto[];
  current_round: number;
  current_turn_index: number;
}

export interface AdvanceCombatTurnCommand {
  battle_id: string;
}

export interface AdvanceCombatTurnResponse {
  current_turn_index: number;
  current_round: number;
  active_combatant_id: string | null;
  turned_advanced: boolean;
}

export interface PreviousCombatTurnCommand {
  battle_id: string;
}

export interface PreviousCombatTurnResponse {
  current_turn_index: number;
  current_round: number;
  active_combatant_id: string | null;
}

export interface SetCombatantInitiativeManualCommand {
  battle_id: string;
  combatant_id: string;
  new_initiative: number;
}

export interface SetCombatantInitiativeManualResponse {
  combatant_id: string;
  initiative: number;
}

export interface ReorderInitiativeQueueCommand {
  battle_id: string;
  ordered_combatant_ids: string[];
}

export interface ReorderInitiativeQueueResponse {
  ordered_combatant_ids: string[];
}

export interface SetCombatantTurnActionStateCommand {
  battle_id: string;
  combatant_id: string;
  state: TurnActionState;
  note?: string;
}

export interface SetCombatantTurnActionStateResponse {
  combatant_id: string;
  state: TurnActionState;
}

/* --------------------------------------------------------------------------  
   Tipo de mutação de saúde/vitalidade.
   -------------------------------------------------------------------------- */

export type HealthMutationType = 'DAMAGE' | 'HEAL' | 'TEMP_HP' | 'CRITICAL_HIT';

export const HEALTH_MUTATION_TYPES: Record<HealthMutationType, { label: string; color: string }> = {
  DAMAGE: { label: 'Dano', color: '#DC2626' },
  HEAL: { label: 'Cura', color: '#10B981' },
  TEMP_HP: { label: 'PV Temporários', color: '#3B82F6' },
  CRITICAL_HIT: { label: 'Dano Crítico', color: '#DC2626' },
};

/* --------------------------------------------------------------------------  
   Tipo de dano para Caçadores Caçados (WoundTrack).
   -------------------------------------------------------------------------- */

export type DamageType = 'BASHING' | 'LETHAL' | 'AGGRAVATED';

export const DAMAGE_TYPES: Record<DamageType, { label: string; symbol: string }> = {
  BASHING: { label: 'Contusivo', symbol: '/' },
  LETHAL: { label: 'Letal', symbol: 'X' },
  AGGRAVATED: { label: 'Agravado', symbol: '*' },
};

/* --------------------------------------------------------------------------  
   Categoria de condição ativa.
   -------------------------------------------------------------------------- */

export type ConditionCategory = 'BUFF' | 'DEBUFF' | 'NEUTRAL' | 'SYSTEM_CONDITION';

export const CONDITION_CATEGORIES: Record<ConditionCategory, { label: string; color: string }> = {
  BUFF: { label: 'Benefício', color: '#10B981' }, // Verde esmeralda
  DEBUFF: { label: 'Debuff', color: '#DC2626' }, // Carmesim
  NEUTRAL: { label: 'Neutro', color: '#6B7280' }, // Cinza
  SYSTEM_CONDITION: { label: 'Condição do Sistema', color: '#6366F1' }, // Índigo
};

/* --------------------------------------------------------------------------  
   Tipo de duração de condição.
   -------------------------------------------------------------------------- */

export type ConditionDurationType = 'INFINITE' | 'ROUNDS' | 'TURNS';

export const CONDITION_DURATION_TYPES: Record<ConditionDurationType, { label: string }> = {
  INFINITE: { label: 'Infinito' },
  ROUNDS: { label: 'Rodadas' },
  TURNS: { label: 'Turnos' },
};

/* --------------------------------------------------------------------------  
   Momento de tick da condição.
   -------------------------------------------------------------------------- */

export type ConditionTickTiming =
  'START_OF_TARGET_TURN' | 'END_OF_TARGET_TURN' | 'START_OF_CASTER_TURN';

export const CONDITION_TICK_TIMINGS: Record<ConditionTickTiming, { label: string }> = {
  START_OF_TARGET_TURN: { label: 'Início do Turno do Alvo' },
  END_OF_TARGET_TURN: { label: 'Fim do Turno do Alvo' },
  START_OF_CASTER_TURN: { label: 'Início do Turno do Conjurador' },
};

/* --------------------------------------------------------------------------  
   Condição ativa em um combatente.
   -------------------------------------------------------------------------- */

export interface ActiveCondition {
  id: string;
  combatant_id: string;
  name: string;
  icon_name: string;
  color_hex: string;
  category: ConditionCategory;
  description: string;
  mechanical_effect_summary: string;
  duration_type: ConditionDurationType;
  remaining_duration: number | null;
  tick_timing: ConditionTickTiming;
  source_combatant_id: string | null;
  recurring_trigger: string | null;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Alvo para aplicação de condição.
   -------------------------------------------------------------------------- */

export interface ConditionTarget {
  combatant_id: string;
  condition_payload: ConditionPayload;
}

/* --------------------------------------------------------------------------  
   Payload para criação de uma condição.
   -------------------------------------------------------------------------- */

export interface ConditionPayload {
  name: string;
  icon_name: string;
  color_hex: string;
  category: ConditionCategory;
  description: string;
  mechanical_effect_summary: string;
  duration_type: ConditionDurationType;
  duration_value: number | null;
  tick_timing: ConditionTickTiming;
  source_combatant_id: string | null;
  recurring_trigger: string | null;
}

/* --------------------------------------------------------------------------  
   Resultado da aplicação de condição.
   -------------------------------------------------------------------------- */

export interface ConditionApplicationResult {
  combatant_id: string;
  condition_id: string;
  success: boolean;
}

/* --------------------------------------------------------------------------  
   Alerta de condição expirada.
   -------------------------------------------------------------------------- */

export interface ExpiredConditionAlert {
  combatant_id: string;
  condition_id: string;
  condition_name: string;
}

/* --------------------------------------------------------------------------  
   Alerta de efeito recorrente disparado.
   -------------------------------------------------------------------------- */

export interface RecurringEffectAlert {
  combatant_id: string;
  condition_id: string;
  condition_name: string;
  trigger_description: string;
}

/* --------------------------------------------------------------------------  
   Resultado de transição de turno com processamento de condições.
   -------------------------------------------------------------------------- */

export interface TurnTransitionResult {
  current_turn_index: number;
  current_round: number;
  active_combatant_id: string | null;
  expired_conditions: ExpiredConditionAlert[];
  triggered_effects: RecurringEffectAlert[];
}

/* --------------------------------------------------------------------------  
   Preset de condição pré-configurada.
   -------------------------------------------------------------------------- */

export interface ConditionPreset {
  id: string;
  name: string;
  icon_name: string;
  color_hex: string;
  category: ConditionCategory;
  description: string;
  mechanical_effect_summary: string;
  duration_type: ConditionDurationType;
  default_duration: number | null;
  tick_timing: ConditionTickTiming;
  recurring_trigger: string | null;
  system_type: string | null;
}

/* --------------------------------------------------------------------------  
   Comandos de aplicação de condição.
   -------------------------------------------------------------------------- */

export interface ApplyConditionToCombatantsCommand {
  battle_id: string;
  targets: ConditionTarget[];
}

export interface ApplyConditionToCombatantsResponse {
  results: ConditionApplicationResult[];
}

export interface UpdateCombatantConditionCommand {
  battle_id: string;
  combatant_id: string;
  condition_id: string;
  new_duration: number | null;
}

export interface UpdateCombatantConditionResponse {
  condition_id: string;
  success: boolean;
}

export interface RemoveCombatantConditionCommand {
  battle_id: string;
  combatant_id: string;
  condition_id: string;
}

export interface RemoveCombatantConditionResponse {
  condition_id: string;
  success: boolean;
}

/* --------------------------------------------------------------------------  
   Resultado de mutação de saúde para um combatente.
   -------------------------------------------------------------------------- */

export interface HealthMutationResultDto {
  combatant_id: string;
  old_hp: number;
  new_hp: number;
  hp_temp: number;
  old_max_hp: number;
  new_max_hp: number;
  wound_track_change: string | null;
  fatigue_change: number | null;
  conditions_changed: string[] | null;
  is_defeated: boolean;
  is_critical_state: boolean;
}

/* --------------------------------------------------------------------------  
   Comandos de aplicação de delta de saúde.
   -------------------------------------------------------------------------- */

export interface HealthMutationDto {
  combatant_ids: string[];
  mutation_type: HealthMutationType;
  amount: number;
  damage_type: DamageType | null;
  is_critical: boolean;
  note: string | null;
}

export interface ApplyCombatantHealthDeltaCommand {
  battle_id: string;
  payload: HealthMutationDto;
}

export interface ApplyCombatantHealthDeltaResponse {
  results: HealthMutationResultDto[];
}

export interface AddCombatantToActiveBattleCommand {
  battle_id: string;
  name: string;
  faction: CombatantFaction;
  grid_x: number;
  grid_y: number;
  width_cells?: number;
  height_cells?: number;
  token_path?: string;
  hp?: number;
  hp_temp?: number;
  max_hp?: number;
  ac?: number;
  initiative?: number;
  conditions_json?: string;
  sheet_id?: string;
}

export interface AddCombatantResponse {
  combatant: Combatant;
}

export interface RemoveCombatantFromBattleCommand {
  battle_id: string;
  combatant_id: string;
}

export interface RemoveCombatantResponse {
  combatant_id: string;
  success: boolean;
}

/* --------------------------------------------------------------------------  
   DTO de combatente para o frontend.
   -------------------------------------------------------------------------- */

export interface CombatantDto {
  id: string;
  battle_id: string;
  name: string;
  faction: CombatantFaction;
  grid_x: number;
  grid_y: number;
  width_cells: number;
  height_cells: number;
  token_path: string | null;
  hp: number;
  hp_temp: number;
  max_hp: number;
  ac: number;
  initiative: number;
  initiative_bonus: number;
  initiative_roll_value: number;
  conditions_json: string;
  conditions: ActiveCondition[];
  turn_action_state: TurnActionState;
  sheet_id: string | null;
  is_alive: boolean;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Posição no grid (para cálculo de deslocamento).
   -------------------------------------------------------------------------- */

export interface GridPosition {
  x: number;
  y: number;
}

/* --------------------------------------------------------------------------  
   Resultado de medição de distância (régua tática).
   -------------------------------------------------------------------------- */

export interface RangeMeasurement {
  from: GridPosition;
  to: GridPosition;
  cells: number;
  distance_px: number;
  distance_units: string;
  within_max_move: boolean;
  max_move_cells: number;
  color: 'green' | 'red';
}

/* --------------------------------------------------------------------------
   Log Cronológico de Combate e Undo/Redo (Passo 31/50)
   -------------------------------------------------------------------------- */

export type CombatLogEventType =
  | 'INITIATIVE_ROLLED'
  | 'TURN_ADVANCED'
  | 'ROUND_STARTED'
  | 'TOKEN_MOVED'
  | 'DAMAGE_APPLIED'
  | 'HEAL_APPLIED'
  | 'CONDITION_ADDED'
  | 'CONDITION_EXPIRED'
  | 'PROP_SPAWNED'
  | 'DOOR_TOGGLED'
  | 'CUSTOM_NOTE'
  | 'UNDO_EXECUTED';

export const COMBAT_LOG_EVENT_TYPES: Record<
  CombatLogEventType,
  { label: string; icon: string; color: string }
> = {
  INITIATIVE_ROLLED: { label: 'Iniciativa rolada', icon: 'game-icons:dice', color: '#6366F1' },
  TURN_ADVANCED: { label: 'Turno avançado', icon: 'game-icons:turn', color: '#D97706' },
  ROUND_STARTED: { label: 'Rodada iniciada', icon: 'game-icons:sun', color: '#FBBF24' },
  TOKEN_MOVED: { label: 'Token movido', icon: 'game-icons:move', color: '#4A90E2' },
  DAMAGE_APPLIED: { label: 'Dano aplicado', icon: 'game-icons:sword', color: '#DC2626' },
  HEAL_APPLIED: { label: 'Cura aplicada', icon: 'game-icons:potion', color: '#10B981' },
  CONDITION_ADDED: { label: 'Condição adicionada', icon: 'game-icons:medal', color: '#8B5CF6' },
  CONDITION_EXPIRED: { label: 'Condição expirada', icon: 'game-icons:clock', color: '#6B7280' },
  PROP_SPAWNED: { label: 'Objeto spawnado', icon: 'game-icons:chest', color: '#D4AF37' },
  DOOR_TOGGLED: { label: 'Porta alternada', icon: 'game-icons:door', color: '#D97706' },
  CUSTOM_NOTE: { label: 'Nota do mestre', icon: 'game-icons:note', color: '#6366F1' },
  UNDO_EXECUTED: { label: 'Ação desfeita', icon: 'game-icons:undo', color: '#DC2626' },
};

export interface CombatLogEntry {
  id: string;
  timestamp: string;
  round: number;
  turn_owner_name: string;
  event_type: CombatLogEventType;
  summary_text: string;
  actor_name: string;
  target_names: string[];
  details_json: string;
  is_secret_gm_only: boolean;
}

export interface BattleHistorySnapshot {
  battle_id: string;
  combatants_json: string;
  current_round: number;
  current_turn_index: number;
  board_props_json: string | null;
  fog_of_war_json: string | null;
  captured_at: string;
  action_label: string;
}

export interface UndoRedoResult {
  state: string | null;
  can_undo: boolean;
  can_redo: boolean;
  undone_action_label: string | null;
  redone_action_label: string | null;
}

export interface UndoRedoStatus {
  can_undo: boolean;
  can_redo: boolean;
  pending_undo_label: string | null;
  pending_redo_label: string | null;
  history_size: number;
}

export interface UndoLastBattleActionCommand {
  battle_id: string;
}

export interface UndoLastBattleActionResponse {
  state: string | null;
  can_undo: boolean;
  can_redo: boolean;
  undone_action_label: string | null;
}

export interface RedoBattleActionCommand {
  battle_id: string;
}

export interface RedoBattleActionResponse {
  state: string | null;
  can_undo: boolean;
  can_redo: boolean;
  redone_action_label: string | null;
}

export interface AppendCustomLogNoteCommand {
  battle_id: string;
  message: string;
  is_secret_gm_only: boolean;
}

export interface AppendCustomLogNoteResponse {
  entry_id: string;
  success: boolean;
}

export interface ExportCombatLogMarkdownCommand {
  battle_id: string;
}

export interface ExportCombatLogMarkdownResponse {
  markdown: string;
  entry_count: number;
}

export interface GetUndoRedoStatusCommand {
  battle_id: string;
}

export interface GetUndoRedoStatusResponse {
  can_undo: boolean;
  can_redo: boolean;
  pending_undo_label: string | null;
  pending_redo_label: string | null;
  history_size: number;
}

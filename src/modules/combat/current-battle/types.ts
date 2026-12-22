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
   Combatente.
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
  max_hp: number;
  ac: number;
  initiative: number;
  conditions_json: string;
  is_alive: boolean;
  created_at: string;
  updated_at: string;
}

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
   Batalha.
   -------------------------------------------------------------------------- */

export interface Battle {
  id: string;
  campaign_id: string;
  name: string;
  status: BattleStatus;
  current_round: number;
  grid_map_id: string | null;
  combatants_json: string;
  active_effects_json: string;
  door_states_json: string;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Re-exporta WorldMap do mundo de cartografia (alias para evitar conflito).
   -------------------------------------------------------------------------- */

export type WorldMap = import('../../worldbuilding/world-map/types').Map;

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
  max_hp?: number;
  ac?: number;
  initiative?: number;
  conditions_json?: string;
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
  max_hp: number;
  ac: number;
  initiative: number;
  conditions_json: string;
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

/* ============================================================================
   DungeonMaster — Tipos de Configurar Jogadores (Passo 38/50)
   Contratos TypeScript para gestão de papéis e permissões de jogadores
   durante a sessão Live.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Papel do cliente na Live.
   -------------------------------------------------------------------------- */

export type LiveClientRole = 'SPECTATOR' | 'PLAYER_OWNER';

export const LIVE_CLIENT_ROLES: { value: LiveClientRole; label: string }[] = [
  { value: 'SPECTATOR', label: 'Espectador' },
  { value: 'PLAYER_OWNER', label: 'Dono de Personagem' },
];

/* --------------------------------------------------------------------------
   Cliente conectado com papel (espelha o backend).
   -------------------------------------------------------------------------- */

export interface ConnectedClientWithRole {
  client_id: string;
  display_name: string;
  is_authenticated: boolean;
  role: LiveClientRole;
  assigned_sheet_id: string | null;
  max_movement_override: number | null;
}

/* --------------------------------------------------------------------------
   Ficha de personagem disponível para atribuição.
   -------------------------------------------------------------------------- */

export interface CharacterSheetSummary {
  id: string;
  character_name: string;
  system_type: string;
}

/* --------------------------------------------------------------------------
   Comandos de entrada via IPC.
   -------------------------------------------------------------------------- */

export interface AssignLiveClientRoleCommand {
  client_id: string;
  role: LiveClientRole;
  assigned_sheet_id: string | undefined;
  max_movement_override: number | undefined;
}

export interface AssignLiveClientRoleResponse {
  success: boolean;
  client_id: string;
  role: string;
  message: string;
}

export interface ResetCombatantTurnMovementCommand {
  battle_id: string;
  combatant_id: string;
}

export interface ResetCombatantTurnMovementResponse {
  success: boolean;
  combatant_id: string;
  message: string;
}

/* --------------------------------------------------------------------------
   Estado global de movimento em combate.
   -------------------------------------------------------------------------- */

export interface GlobalMovementSettings {
  default_max_movement_per_turn: number;
  allow_player_movement: boolean;
}

/* --------------------------------------------------------------------------
   Presets rápidos de movimento (unidades/quadrados).
   -------------------------------------------------------------------------- */

export const MOVEMENT_PRESETS: { label: string; value: number }[] = [
  { label: '6 quadrados', value: 6 },
  { label: '9 metros', value: 9 },
  { label: '30 pés', value: 9 },
  { label: '12 metros', value: 12 },
  { label: 'Personalizado', value: -1 },
];

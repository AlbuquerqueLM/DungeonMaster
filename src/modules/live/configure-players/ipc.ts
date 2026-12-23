/* ============================================================================
   DungeonMaster — IPC Client de Configurar Jogadores (Passo 38/50)
   Wrapper tipado para comandos IPC de gestão de papéis e movimento via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  AssignLiveClientRoleCommand,
  AssignLiveClientRoleResponse,
  ResetCombatantTurnMovementCommand,
  ResetCombatantTurnMovementResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------
   Atribui papel e ficha a um cliente Live.
   -------------------------------------------------------------------------- */

export async function assignLiveClientRole(
  input: AssignLiveClientRoleCommand
): Promise<AssignLiveClientRoleResponse> {
  return invoke<AssignLiveClientRoleResponse>(
    'assign_live_client_role',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Reseta o orçamento de movimento de um combatente no turno.
   -------------------------------------------------------------------------- */

export async function resetCombatantTurnMovement(
  input: ResetCombatantTurnMovementCommand
): Promise<ResetCombatantTurnMovementResponse> {
  return invoke<ResetCombatantTurnMovementResponse>(
    'reset_combatant_turn_movement',
    input as unknown as InvokeArgs
  );
}

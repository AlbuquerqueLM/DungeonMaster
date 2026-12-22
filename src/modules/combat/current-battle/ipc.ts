/* ============================================================================
   DungeonMaster — IPC Client de Batalha Atual (Passo 26/50)
   Wrapper tipado para comandos IPC de batalha ativa via Tauri invoke.
   ============================================================================ */

import { emit } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import type {
  AddCombatantToActiveBattleCommand,
  AddCombatantResponse,
  GetActiveBattleStateResponse,
  MoveCombatantTokenCommand,
  MoveCombatantTokenResponse,
  RemoveCombatantFromBattleCommand,
  RemoveCombatantResponse,
  ToggleBattleDoorCommand,
  ToggleBattleDoorResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------  
   Obtém o estado completo da batalha ativa de uma campanha.
   -------------------------------------------------------------------------- */

export async function getActiveBattleState(
  campaignId: string
): Promise<GetActiveBattleStateResponse> {
  return invoke<GetActiveBattleStateResponse>('get_active_battle_state', {
    campaign_id: campaignId,
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Move um token de combatente no grid tático.
   Emite evento Tauri 'battle:token_moved' para sincronização futura.
   -------------------------------------------------------------------------- */

export async function moveCombatantToken(
  input: MoveCombatantTokenCommand
): Promise<MoveCombatantTokenResponse> {
  const response = await invoke<MoveCombatantTokenResponse>(
    'move_combatant_token',
    input as unknown as InvokeArgs
  );

  // Emite evento para Visão do Espectador e Modo Live.
  await emit('battle:token_moved', {
    battle_id: input.battle_id,
    combatant_id: input.combatant_id,
    grid_x: response.grid_x,
    grid_y: response.grid_y,
  });

  return response;
}

/* --------------------------------------------------------------------------  
   Alterna o estado de uma porta interativa (OPEN <-> CLOSED).
   -------------------------------------------------------------------------- */

export async function toggleBattleDoor(
  input: ToggleBattleDoorCommand
): Promise<ToggleBattleDoorResponse> {
  return invoke<ToggleBattleDoorResponse>('toggle_battle_door', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Adiciona um combatente à batalha ativa.
   -------------------------------------------------------------------------- */

export async function addCombatantToActiveBattle(
  input: AddCombatantToActiveBattleCommand
): Promise<AddCombatantResponse> {
  return invoke<AddCombatantResponse>(
    'add_combatant_to_active_battle',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------  
   Remove um combatente da batalha.
   -------------------------------------------------------------------------- */

export async function removeCombatantFromBattle(
  input: RemoveCombatantFromBattleCommand
): Promise<RemoveCombatantResponse> {
  return invoke<RemoveCombatantResponse>(
    'remove_combatant_from_battle',
    input as unknown as InvokeArgs
  );
}

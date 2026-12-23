/* ============================================================================
   DungeonMaster — IPC Client de Batalha Atual (Passo 26/50)
   Wrapper tipado para comandos IPC de batalha ativa via Tauri invoke.
   ============================================================================ */

import { emit } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import type {
  AddCombatantToActiveBattleCommand,
  AddCombatantResponse,
  AdvanceCombatTurnCommand,
  AdvanceCombatTurnResponse,
  ApplyCombatantHealthDeltaCommand,
  ApplyCombatantHealthDeltaResponse,
  ApplyConditionToCombatantsCommand,
  ApplyConditionToCombatantsResponse,
  AppendCustomLogNoteCommand,
  AppendCustomLogNoteResponse,
  ExportCombatLogMarkdownCommand,
  ExportCombatLogMarkdownResponse,
  GetActiveBattleStateResponse,
  InitiativeQueueEntryDto,
  MoveCombatantTokenCommand,
  MoveCombatantTokenResponse,
  PreviousCombatTurnCommand,
  PreviousCombatTurnResponse,
  RedoBattleActionCommand,
  RedoBattleActionResponse,
  RemoveCombatantFromBattleCommand,
  RemoveCombatantResponse,
  ReorderInitiativeQueueCommand,
  ReorderInitiativeQueueResponse,
  RollBattleInitiativeCommand,
  RollBattleInitiativeResponse,
  SetCombatantInitiativeManualCommand,
  SetCombatantInitiativeManualResponse,
  SetCombatantTurnActionStateCommand,
  SetCombatantTurnActionStateResponse,
  ToggleBattleDoorCommand,
  ToggleBattleDoorResponse,
  TurnTransitionResult,
  UndoLastBattleActionCommand,
  UndoLastBattleActionResponse,
  UndoRedoStatus,
  UpdateCombatantConditionCommand,
  UpdateCombatantConditionResponse,
  RemoveCombatantConditionCommand,
  RemoveCombatantConditionResponse,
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

/* --------------------------------------------------------------------------  
   Rola iniciativa para os combatentes da batalha.
   -------------------------------------------------------------------------- */

export async function rollBattleInitiative(
  input: RollBattleInitiativeCommand
): Promise<RollBattleInitiativeResponse> {
  return invoke<RollBattleInitiativeResponse>(
    'roll_battle_initiative',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------  
   Avança para o próximo turno da batalha.
   Emite evento 'battle:turn_changed' para sincronização com Modo Live.
   -------------------------------------------------------------------------- */

export async function advanceCombatTurn(
  input: AdvanceCombatTurnCommand
): Promise<AdvanceCombatTurnResponse> {
  const response = await invoke<AdvanceCombatTurnResponse>(
    'advance_combat_turn',
    input as unknown as InvokeArgs
  );

  if (response.active_combatant_id) {
    await emit('battle:turn_changed', {
      battle_id: input.battle_id,
      combatant_id: response.active_combatant_id,
      current_turn_index: response.current_turn_index,
      current_round: response.current_round,
    });
  }

  return response;
}

/* --------------------------------------------------------------------------  
   Volta ao turno anterior da batalha.
   Emite evento 'battle:turn_changed' para sincronização com Modo Live.
   -------------------------------------------------------------------------- */

export async function previousCombatTurn(
  input: PreviousCombatTurnCommand
): Promise<PreviousCombatTurnResponse> {
  const response = await invoke<PreviousCombatTurnResponse>(
    'previous_combat_turn',
    input as unknown as InvokeArgs
  );

  if (response.active_combatant_id) {
    await emit('battle:turn_changed', {
      battle_id: input.battle_id,
      combatant_id: response.active_combatant_id,
      current_turn_index: response.current_turn_index,
      current_round: response.current_round,
    });
  }

  return response;
}

/* --------------------------------------------------------------------------  
   Define o valor de iniciativa manualmente.
   -------------------------------------------------------------------------- */

export async function setCombatantInitiativeManual(
  input: SetCombatantInitiativeManualCommand
): Promise<SetCombatantInitiativeManualResponse> {
  return invoke<SetCombatantInitiativeManualResponse>(
    'set_combatant_initiative_manual',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------  
   Reordena a fila de iniciativa por IDs ordenados.
   -------------------------------------------------------------------------- */

export async function reorderInitiativeQueue(
  input: ReorderInitiativeQueueCommand
): Promise<ReorderInitiativeQueueResponse> {
  return invoke<ReorderInitiativeQueueResponse>(
    'reorder_initiative_queue',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------  
   Define o estado de ação de turno de um combatente.
   -------------------------------------------------------------------------- */

export async function setCombatantTurnActionState(
  input: SetCombatantTurnActionStateCommand
): Promise<SetCombatantTurnActionStateResponse> {
  return invoke<SetCombatantTurnActionStateResponse>(
    'set_combatant_turn_action_state',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------  
   Obtém a fila de iniciativa ordenada.
   -------------------------------------------------------------------------- */

export async function getInitiativeQueue(battleId: string): Promise<InitiativeQueueEntryDto[]> {
  return invoke<InitiativeQueueEntryDto[]>('get_initiative_queue', {
    battle_id: battleId,
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Aplica delta de saúde/vitalidade a combatentes.
   Emite evento Tauri 'battle:health_changed' para animações VFX e espectador.
   -------------------------------------------------------------------------- */

export async function applyCombatantHealthDelta(
  input: ApplyCombatantHealthDeltaCommand
): Promise<ApplyCombatantHealthDeltaResponse> {
  const response = await invoke<ApplyCombatantHealthDeltaResponse>(
    'apply_combatant_health_delta',
    input as unknown as InvokeArgs
  );

  // Emite evento para cada combatente afetado.
  for (const result of response.results) {
    await emit('battle:health_changed', {
      battle_id: input.battle_id,
      combatant_id: result.combatant_id,
      delta: result.new_hp - result.old_hp,
      mutation_type: input.payload.mutation_type,
      new_state: result.new_hp,
      is_critical_state: result.is_critical_state,
      is_defeated: result.is_defeated,
    });
  }

  return response;
}

/* --------------------------------------------------------------------------  
   Aplica uma ou mais condições a combatentes.
   Emite evento Tauri 'battle:condition_applied' para animações VFX e espectador.
   -------------------------------------------------------------------------- */

export async function applyConditionToCombatants(
  input: ApplyConditionToCombatantsCommand
): Promise<ApplyConditionToCombatantsResponse> {
  const response = await invoke<ApplyConditionToCombatantsResponse>(
    'apply_condition_to_combatants',
    input as unknown as InvokeArgs
  );

  for (const result of response.results) {
    await emit('battle:condition_applied', {
      battle_id: input.battle_id,
      combatant_id: result.combatant_id,
      condition_id: result.condition_id,
      success: result.success,
    });
  }

  return response;
}

/* --------------------------------------------------------------------------  
   Atualiza a duração de uma condição em um combatente.
   -------------------------------------------------------------------------- */

export async function updateCombatantCondition(
  input: UpdateCombatantConditionCommand
): Promise<UpdateCombatantConditionResponse> {
  const response = await invoke<UpdateCombatantConditionResponse>(
    'update_combatant_condition',
    input as unknown as InvokeArgs
  );

  await emit('battle:condition_updated', {
    battle_id: input.battle_id,
    combatant_id: input.combatant_id,
    condition_id: input.condition_id,
    new_duration: input.new_duration,
    success: response.success,
  });

  return response;
}

/* --------------------------------------------------------------------------  
   Remove uma condição de um combatente.
   -------------------------------------------------------------------------- */

export async function removeCombatantCondition(
  input: RemoveCombatantConditionCommand
): Promise<RemoveCombatantConditionResponse> {
  const response = await invoke<RemoveCombatantConditionResponse>(
    'remove_combatant_condition',
    input as unknown as InvokeArgs
  );

  await emit('battle:condition_removed', {
    battle_id: input.battle_id,
    combatant_id: input.combatant_id,
    condition_id: input.condition_id,
    success: response.success,
  });

  return response;
}

/* --------------------------------------------------------------------------
   Processa ticks de condições no início/fim de turno.
   Chamado durante advance_combat_turn/previous_combat_turn.
   Emite eventos Tauri 'battle:condition_expired' e 'battle:condition_recurring'.
   -------------------------------------------------------------------------- */

export async function processConditionTicks(battleId: string): Promise<TurnTransitionResult> {
  const response = await invoke<TurnTransitionResult>('process_condition_ticks', {
    battle_id: battleId,
  } as unknown as InvokeArgs);

  for (const expired of response.expired_conditions) {
    await emit('battle:condition_expired', {
      battle_id: battleId,
      combatant_id: expired.combatant_id,
      condition_id: expired.condition_id,
      condition_name: expired.condition_name,
    });
  }

  for (const triggered of response.triggered_effects) {
    await emit('battle:condition_recurring', {
      battle_id: battleId,
      combatant_id: triggered.combatant_id,
      condition_id: triggered.condition_id,
      condition_name: triggered.condition_name,
      trigger_description: triggered.trigger_description,
    });
  }

  return response;
}

/* --------------------------------------------------------------------------
   Desfazer última ação da batalha.
   -------------------------------------------------------------------------- */

export async function undoLastBattleAction(
  input: UndoLastBattleActionCommand
): Promise<UndoLastBattleActionResponse> {
  const response = await invoke<UndoLastBattleActionResponse>(
    'undo_last_battle_action',
    input as unknown as InvokeArgs
  );

  await emit('battle:state_restored', {
    battle_id: input.battle_id,
    action: 'undo',
    undone_action_label: response.undone_action_label,
    can_undo: response.can_undo,
    can_redo: response.can_redo,
  });

  return response;
}

/* --------------------------------------------------------------------------
   Refazer ação desfeita.
   -------------------------------------------------------------------------- */

export async function redoBattleAction(
  input: RedoBattleActionCommand
): Promise<RedoBattleActionResponse> {
  const response = await invoke<RedoBattleActionResponse>(
    'redo_battle_action',
    input as unknown as InvokeArgs
  );

  await emit('battle:state_restored', {
    battle_id: input.battle_id,
    action: 'redo',
    redone_action_label: response.redone_action_label,
    can_undo: response.can_undo,
    can_redo: response.can_redo,
  });

  return response;
}

/* --------------------------------------------------------------------------
   Adicionar nota personalizada ao log de combate.
   -------------------------------------------------------------------------- */

export async function appendCustomCombatLogNote(
  input: AppendCustomLogNoteCommand
): Promise<AppendCustomLogNoteResponse> {
  const response = await invoke<AppendCustomLogNoteResponse>(
    'append_custom_combat_log_note',
    input as unknown as InvokeArgs
  );

  await emit('battle:combat_log_entry', {
    battle_id: input.battle_id,
    entry_id: response.entry_id,
    message: input.message,
    is_secret_gm_only: input.is_secret_gm_only,
  });

  return response;
}

/* --------------------------------------------------------------------------
   Exportar log de combate em Markdown.
   -------------------------------------------------------------------------- */

export async function exportCombatLogMarkdown(
  input: ExportCombatLogMarkdownCommand
): Promise<ExportCombatLogMarkdownResponse> {
  return invoke<ExportCombatLogMarkdownResponse>(
    'export_combat_log_markdown',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Obter status de Undo/Redo para uma batalha.
   -------------------------------------------------------------------------- */

export async function getUndoRedoStatus(battleId: string): Promise<UndoRedoStatus> {
  return invoke<UndoRedoStatus>('get_undo_redo_status', {
    battle_id: battleId,
  } as unknown as InvokeArgs);
}

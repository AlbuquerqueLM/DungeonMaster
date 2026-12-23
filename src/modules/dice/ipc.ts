/* ============================================================================
   DungeonMaster — IPC Client de Dados (Passo 40/50)
   Wrapper tipado para comandos IPC de rolagem de dados via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  RollDiceCommandDto,
  RollDiceResponseDto,
  GetDiceHistoryCommandDto,
  GetDiceHistoryResponseDto,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------
   Rolar dados com avaliação polimórfica por sistema de RPG.
   -------------------------------------------------------------------------- */

export async function rollDice(input: RollDiceCommandDto): Promise<RollDiceResponseDto> {
  return invoke<RollDiceResponseDto>('roll_dice', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------
   Obter histórico de rolagens da sessão.
   -------------------------------------------------------------------------- */

export async function getDiceHistory(
  input: GetDiceHistoryCommandDto
): Promise<GetDiceHistoryResponseDto> {
  return invoke<GetDiceHistoryResponseDto>('get_dice_history', input as unknown as InvokeArgs);
}

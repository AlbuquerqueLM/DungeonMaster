/* ============================================================================
   DungeonMaster — Search IPC Client (Passo 09/50)
   Wrapper tipado para o comando IPC global_search via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type { GlobalSearchCommand, GlobalSearchResponse } from './types';

type InvokeArgs = Record<string, unknown>;

export async function globalSearch(input: GlobalSearchCommand): Promise<GlobalSearchResponse> {
  return invoke<GlobalSearchResponse>('global_search', input as unknown as InvokeArgs);
}

/* ============================================================================
   DungeonMaster — IPC Client de Ativos de Combate (Passo 24/50)
   Wrapper tipado para comandos IPC de ativos de combate via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  CreateCombatAssetCommand,
  CreateCombatAssetResponse,
  DeleteCombatAssetCommand,
  DeleteCombatAssetResponse,
  GetCombatAssetResponse,
  ListCombatAssetsFilters,
  ListCombatAssetsResponse,
  UpdateCombatAssetCommand,
  UpdateCombatAssetResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------  
   Lista ativos de combate de uma campanha (com filtros opcionais).
   -------------------------------------------------------------------------- */

export async function listCombatAssets(
  campaignId: string,
  filters?: ListCombatAssetsFilters
): Promise<ListCombatAssetsResponse> {
  return invoke<ListCombatAssetsResponse>('list_combat_assets', {
    campaign_id: campaignId,
    filters: filters ?? {},
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Obtém um ativo de combate pelo ID.
   -------------------------------------------------------------------------- */

export async function getCombatAsset(id: string): Promise<GetCombatAssetResponse> {
  return invoke<GetCombatAssetResponse>('get_combat_asset', {
    id,
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Cria um novo ativo de combate.
   -------------------------------------------------------------------------- */

export async function createCombatAsset(
  input: CreateCombatAssetCommand
): Promise<CreateCombatAssetResponse> {
  return invoke<CreateCombatAssetResponse>('create_combat_asset', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Atualiza um ativo de combate existente.
   -------------------------------------------------------------------------- */

export async function updateCombatAsset(
  input: UpdateCombatAssetCommand
): Promise<UpdateCombatAssetResponse> {
  return invoke<UpdateCombatAssetResponse>('update_combat_asset', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Exclui um ativo de combate.
   -------------------------------------------------------------------------- */

export async function deleteCombatAsset(
  input: DeleteCombatAssetCommand
): Promise<DeleteCombatAssetResponse> {
  return invoke<DeleteCombatAssetResponse>('delete_combat_asset', input as unknown as InvokeArgs);
}

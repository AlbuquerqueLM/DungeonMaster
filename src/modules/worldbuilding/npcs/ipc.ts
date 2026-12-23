/* ============================================================================
   DungeonMaster — IPC Client de NPCs (Passo 21/50)
   Wrapper tipado para comandos IPC de NPCs via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  CreateNpcCommand,
  CreateNpcResponse,
  DeleteNpcCommand,
  DeleteNpcResponse,
  GetNpcDetailsResponse,
  GetNpcResponse,
  GetNpcStatBlockTemplateCommandDto,
  GetNpcStatBlockTemplateResponseDto,
  ListNpcsFilters,
  ListNpcsResponse,
  SpawnNpcIntoActiveBattleCommandDto,
  SpawnNpcIntoActiveBattleResponseDto,
  UpdateNpcCommand,
  UpdateNpcResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------  
   Lista NPCs de uma campanha (com filtros opcionais).
   -------------------------------------------------------------------------- */

export async function listNpcs(
  campaignId: string,
  filters?: ListNpcsFilters
): Promise<ListNpcsResponse> {
  return invoke<ListNpcsResponse>('list_npcs', {
    campaign_id: campaignId,
    filters: filters ?? {},
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Obtém um NPC pelo ID.
   -------------------------------------------------------------------------- */

export async function getNpc(id: string): Promise<GetNpcResponse> {
  return invoke<GetNpcResponse>('get_npc', {
    id,
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Cria um novo NPC.
   -------------------------------------------------------------------------- */

export async function createNpc(input: CreateNpcCommand): Promise<CreateNpcResponse> {
  return invoke<CreateNpcResponse>('create_npc', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Atualiza um NPC existente.
   -------------------------------------------------------------------------- */

export async function updateNpc(input: UpdateNpcCommand): Promise<UpdateNpcResponse> {
  return invoke<UpdateNpcResponse>('update_npc', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Exclui um NPC.
   -------------------------------------------------------------------------- */

export async function deleteNpc(input: DeleteNpcCommand): Promise<DeleteNpcResponse> {
  return invoke<DeleteNpcResponse>('delete_npc', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Obtém detalhes hidratados do NPC (dossiê de interpretação).
   -------------------------------------------------------------------------- */

export async function getNpcDetails(npcId: string): Promise<GetNpcDetailsResponse> {
  return invoke<GetNpcDetailsResponse>('get_npc_details', {
    npc_id: npcId,
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Obtém o stat block compacto de um NPC (Passo 43/50).
   -------------------------------------------------------------------------- */

export async function getNpcStatBlockTemplate(
  input: GetNpcStatBlockTemplateCommandDto
): Promise<GetNpcStatBlockTemplateResponseDto> {
  return invoke<GetNpcStatBlockTemplateResponseDto>(
    'get_npc_stat_block_template',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------  
   Instancia um ou mais exemplares de um NPC na batalha ativa (Passo 43/50).
   -------------------------------------------------------------------------- */

export async function spawnNpcIntoActiveBattle(
  input: SpawnNpcIntoActiveBattleCommandDto
): Promise<SpawnNpcIntoActiveBattleResponseDto> {
  return invoke<SpawnNpcIntoActiveBattleResponseDto>(
    'spawn_npc_into_active_battle',
    input as unknown as InvokeArgs
  );
}

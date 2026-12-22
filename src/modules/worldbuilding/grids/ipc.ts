/* ============================================================================
   DungeonMaster — IPC Client de Grids Táticos (Passo 22/50)
   Wrapper tipado para comandos IPC de grids táticos via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  CreateTacticalGridCommand,
  CreateTacticalGridResponse,
  DuplicateTacticalGridCommand,
  DuplicateTacticalGridResponse,
  ListTacticalGridsFilters,
  ListTacticalGridsResponse,
  UpdateGridConfigCommand,
  UpdateGridConfigResponse,
  UploadTacticalGridCommand,
  UploadTacticalGridResponse,
  ListWallSegmentsCommand,
  ListWallSegmentsResponse,
  CreateWallSegmentCommand,
  CreateWallSegmentResponse,
  UpdateWallSegmentCommand,
  UpdateWallSegmentResponse,
  DeleteWallSegmentCommand,
  DeleteWallSegmentResponse,
  ListLightSourcesCommand,
  ListLightSourcesResponse,
  CreateLightSourceCommand,
  CreateLightSourceResponse,
  UpdateLightSourceCommand,
  UpdateLightSourceResponse,
  DeleteLightSourceCommand,
  DeleteLightSourceResponse,
  UpdateGridFogAndLightingCommand,
  UpdateGridFogAndLightingResponse,
} from './types';
import type {
  DeleteMapCommand,
  DeleteMapResponse,
  GetMapResponse,
  ListMapsResponse,
} from '../world-map/types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------  
   Lista grids táticos de uma campanha (com filtros opcionais).
   -------------------------------------------------------------------------- */

export async function listTacticalGrids(
  campaignId: string,
  filters?: ListTacticalGridsFilters
): Promise<ListTacticalGridsResponse> {
  return invoke<ListTacticalGridsResponse>('list_tactical_grids', {
    campaign_id: campaignId,
    filters: filters ?? {},
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Obtém um grid tático pelo ID.
   -------------------------------------------------------------------------- */

export async function getTacticalGrid(id: string): Promise<GetMapResponse> {
  return invoke<GetMapResponse>('get_tactical_grid', {
    id,
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Cria um grid tático vazio (sem imagem).
   -------------------------------------------------------------------------- */

export async function createTacticalGrid(
  input: CreateTacticalGridCommand
): Promise<CreateTacticalGridResponse> {
  return invoke<CreateTacticalGridResponse>('create_tactical_grid', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Faz upload de um grid tático (processa imagem e gera tiles).
   -------------------------------------------------------------------------- */

export async function uploadTacticalGrid(
  input: UploadTacticalGridCommand
): Promise<UploadTacticalGridResponse> {
  return invoke<UploadTacticalGridResponse>('upload_tactical_grid', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Atualiza a configuração completa do grid tático.
   -------------------------------------------------------------------------- */

export async function updateTacticalGridConfig(
  input: UpdateGridConfigCommand
): Promise<UpdateGridConfigResponse> {
  return invoke<UpdateGridConfigResponse>(
    'update_tactical_grid_config',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------  
   Duplica um grid tático com um novo nome.
   -------------------------------------------------------------------------- */

export async function duplicateTacticalGrid(
  input: DuplicateTacticalGridCommand
): Promise<DuplicateTacticalGridResponse> {
  return invoke<DuplicateTacticalGridResponse>(
    'duplicate_tactical_grid',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------  
   Exclui um grid tático.
   -------------------------------------------------------------------------- */

export async function deleteTacticalGrid(input: DeleteMapCommand): Promise<DeleteMapResponse> {
  return invoke<DeleteMapResponse>('delete_tactical_grid', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Lista todos os mapas de uma campanha (incluindo grids táticos).
   -------------------------------------------------------------------------- */

export async function listAllMaps(campaignId: string): Promise<ListMapsResponse> {
  return invoke<ListMapsResponse>('list_all_maps', {
    campaign_id: campaignId,
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Fog of War — Paredes vetoriais.
   -------------------------------------------------------------------------- */

export async function listWallSegments(
  input: ListWallSegmentsCommand
): Promise<ListWallSegmentsResponse> {
  return invoke<ListWallSegmentsResponse>('list_wall_segments', input as unknown as InvokeArgs);
}

export async function createWallSegment(
  input: CreateWallSegmentCommand
): Promise<CreateWallSegmentResponse> {
  return invoke<CreateWallSegmentResponse>('create_wall_segment', input as unknown as InvokeArgs);
}

export async function updateWallSegment(
  input: UpdateWallSegmentCommand
): Promise<UpdateWallSegmentResponse> {
  return invoke<UpdateWallSegmentResponse>('update_wall_segment', input as unknown as InvokeArgs);
}

export async function deleteWallSegment(
  input: DeleteWallSegmentCommand
): Promise<DeleteWallSegmentResponse> {
  return invoke<DeleteWallSegmentResponse>('delete_wall_segment', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Fog of War — Fontes de luz.
   -------------------------------------------------------------------------- */

export async function listLightSources(
  input: ListLightSourcesCommand
): Promise<ListLightSourcesResponse> {
  return invoke<ListLightSourcesResponse>('list_light_sources', input as unknown as InvokeArgs);
}

export async function createLightSource(
  input: CreateLightSourceCommand
): Promise<CreateLightSourceResponse> {
  return invoke<CreateLightSourceResponse>('create_light_source', input as unknown as InvokeArgs);
}

export async function updateLightSource(
  input: UpdateLightSourceCommand
): Promise<UpdateLightSourceResponse> {
  return invoke<UpdateLightSourceResponse>('update_light_source', input as unknown as InvokeArgs);
}

export async function deleteLightSource(
  input: DeleteLightSourceCommand
): Promise<DeleteLightSourceResponse> {
  return invoke<DeleteLightSourceResponse>('delete_light_source', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Fog of War — Configuração global (nevoa + paredes + luzes).
   -------------------------------------------------------------------------- */

export async function updateGridFogAndLighting(
  input: UpdateGridFogAndLightingCommand
): Promise<UpdateGridFogAndLightingResponse> {
  return invoke<UpdateGridFogAndLightingResponse>(
    'update_grid_fog_and_lighting',
    input as unknown as InvokeArgs
  );
}

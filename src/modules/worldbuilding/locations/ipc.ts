/* ============================================================================
   DungeonMaster — IPC Client de Lugares (Passo 20/50)
   Wrapper tipado para comandos IPC da Wiki de Worldbuilding via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  CreateLocationCommand,
  CreateLocationResponse,
  DeleteLocationCommand,
  DeleteLocationResponse,
  GetLocationDetailsResponse,
  GetLocationResponse,
  ListLocationsFlatResponse,
  ListLocationsTreeResponse,
  UpdateLocationCommand,
  UpdateLocationResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------  
   Árvore hierárquica de lugares de uma campanha.
   -------------------------------------------------------------------------- */

export async function listLocationsTree(campaignId: string): Promise<ListLocationsTreeResponse> {
  return invoke<ListLocationsTreeResponse>('list_locations_tree', {
    campaign_id: campaignId,
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Lista plana de lugares (para seletores e vinculamento).
   -------------------------------------------------------------------------- */

export async function listLocationsFlat(campaignId: string): Promise<ListLocationsFlatResponse> {
  return invoke<ListLocationsFlatResponse>('list_locations_flat', {
    campaign_id: campaignId,
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Obter lugar pelo ID.
   -------------------------------------------------------------------------- */

export async function getLocation(id: string): Promise<GetLocationResponse> {
  return invoke<GetLocationResponse>('get_location', {
    id,
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Criar novo lugar.
   -------------------------------------------------------------------------- */

export async function createLocation(
  input: CreateLocationCommand
): Promise<CreateLocationResponse> {
  return invoke<CreateLocationResponse>('create_location', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Atualizar lugar existente.
   -------------------------------------------------------------------------- */

export async function updateLocation(
  input: UpdateLocationCommand
): Promise<UpdateLocationResponse> {
  return invoke<UpdateLocationResponse>('update_location', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Excluir lugar.
   -------------------------------------------------------------------------- */

export async function deleteLocation(
  input: DeleteLocationCommand
): Promise<DeleteLocationResponse> {
  return invoke<DeleteLocationResponse>('delete_location', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Obter detalhes hidratados do lugar (página da Wiki).
   -------------------------------------------------------------------------- */

export async function getLocationDetails(locationId: string): Promise<GetLocationDetailsResponse> {
  return invoke<GetLocationDetailsResponse>('get_location_details', {
    location_id: locationId,
  } as unknown as InvokeArgs);
}

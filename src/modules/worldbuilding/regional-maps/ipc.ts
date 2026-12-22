/* ============================================================================
   DungeonMaster — IPC Client de Mapas Regionais (Passo 19/50)
   Wrapper tipado para comandos IPC de cartografia regional via Tauri invoke.
   Reutiliza os comandos existentes do módulo world-map (list_regional_maps,
   create_regional_map, link_map_to_location, update_map_metadata).
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  CreateRegionalMapCommand,
  CreateRegionalMapResponse,
  LinkMapToLocationCommand,
  LinkMapToLocationResponse,
  ListMapsResponse,
  UpdateMapMetadataCommand,
  UpdateMapMetadataResponse,
} from '../world-map/types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------  
   Listagem de mapas regionais de uma campanha.
   -------------------------------------------------------------------------- */

export async function listRegionalMaps(campaignId: string): Promise<ListMapsResponse> {
  return invoke<ListMapsResponse>('list_regional_maps', {
    campaign_id: campaignId,
  } as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Criação de mapa regional (fatia imagem e gera tiles via backend).
   -------------------------------------------------------------------------- */

export async function createRegionalMap(
  input: CreateRegionalMapCommand
): Promise<CreateRegionalMapResponse> {
  return invoke<CreateRegionalMapResponse>('create_regional_map', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Vinculação bidirecional mapa <-> localização.
   -------------------------------------------------------------------------- */

export async function linkMapToLocation(
  input: LinkMapToLocationCommand
): Promise<LinkMapToLocationResponse> {
  return invoke<LinkMapToLocationResponse>('link_map_to_location', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Atualização de metadados (nome) de um mapa regional.
   -------------------------------------------------------------------------- */

export async function updateMapMetadata(
  input: UpdateMapMetadataCommand
): Promise<UpdateMapMetadataResponse> {
  return invoke<UpdateMapMetadataResponse>('update_map_metadata', input as unknown as InvokeArgs);
}

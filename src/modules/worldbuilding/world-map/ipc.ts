/* ============================================================================
   DungeonMaster — IPC Client de Mapas (Passo 17/50)
   Wrapper tipado para comandos IPC de cartografia via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  CreateMapCommand,
  CreateMapResponse,
  CreateRegionalMapCommand,
  CreateRegionalMapResponse,
  DeleteMapCommand,
  DeleteMapResponse,
  GetMapResponse,
  LinkMapToLocationCommand,
  LinkMapToLocationResponse,
  ListMapsResponse,
  SaveMapAnnotationsCommand,
  SaveMapAnnotationsResponse,
  UpdateMapMetadataCommand,
  UpdateMapMetadataResponse,
  UpdateMapScaleConfigCommand,
  UpdateMapScaleConfigResponse,
  UpdatePartyPositionCommand,
  UpdatePartyPositionResponse,
  UploadWorldMapCommand,
  UploadWorldMapResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

export async function listMaps(campaignId: string, mapType?: string): Promise<ListMapsResponse> {
  return invoke<ListMapsResponse>('list_maps', {
    campaign_id: campaignId,
    map_type: mapType ?? null,
  } as unknown as InvokeArgs);
}

export async function getMap(id: string): Promise<GetMapResponse> {
  return invoke<GetMapResponse>('get_map', { id } as unknown as InvokeArgs);
}

export async function createMap(input: CreateMapCommand): Promise<CreateMapResponse> {
  return invoke<CreateMapResponse>('create_map', input as unknown as InvokeArgs);
}

export async function uploadWorldMap(
  input: UploadWorldMapCommand
): Promise<UploadWorldMapResponse> {
  return invoke<UploadWorldMapResponse>('upload_world_map', input as unknown as InvokeArgs);
}

export async function updateMapScaleConfig(
  input: UpdateMapScaleConfigCommand
): Promise<UpdateMapScaleConfigResponse> {
  return invoke<UpdateMapScaleConfigResponse>(
    'update_map_scale_config',
    input as unknown as InvokeArgs
  );
}

export async function updatePartyPosition(
  input: UpdatePartyPositionCommand
): Promise<UpdatePartyPositionResponse> {
  return invoke<UpdatePartyPositionResponse>(
    'update_party_position',
    input as unknown as InvokeArgs
  );
}

export async function deleteMap(input: DeleteMapCommand): Promise<DeleteMapResponse> {
  return invoke<DeleteMapResponse>('delete_map', input as unknown as InvokeArgs);
}

export async function saveMapAnnotations(
  input: SaveMapAnnotationsCommand
): Promise<SaveMapAnnotationsResponse> {
  return invoke<SaveMapAnnotationsResponse>('save_map_annotations', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Mapas Regionais (Passo 19/50)
   -------------------------------------------------------------------------- */

export async function listRegionalMaps(campaignId: string): Promise<ListMapsResponse> {
  return invoke<ListMapsResponse>('list_regional_maps', {
    campaign_id: campaignId,
  } as unknown as InvokeArgs);
}

export async function createRegionalMap(
  input: CreateRegionalMapCommand
): Promise<CreateRegionalMapResponse> {
  return invoke<CreateRegionalMapResponse>('create_regional_map', input as unknown as InvokeArgs);
}

export async function linkMapToLocation(
  input: LinkMapToLocationCommand
): Promise<LinkMapToLocationResponse> {
  return invoke<LinkMapToLocationResponse>('link_map_to_location', input as unknown as InvokeArgs);
}

export async function updateMapMetadata(
  input: UpdateMapMetadataCommand
): Promise<UpdateMapMetadataResponse> {
  return invoke<UpdateMapMetadataResponse>('update_map_metadata', input as unknown as InvokeArgs);
}

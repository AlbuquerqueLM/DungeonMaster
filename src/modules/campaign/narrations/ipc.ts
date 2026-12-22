/* ============================================================================
   DungeonMaster — Narration IPC Client (Passo 10/50)
   Wrapper tipado para comandos IPC de narração via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  CreateNarrationCanvasCommand,
  CreateNarrationCanvasResponse,
  DeleteNarrationCanvasCommand,
  GetNarrationCanvasResponse,
  HydrateCanvasEntitiesCommand,
  HydrateCanvasEntitiesResponse,
  ListNarrationCanvasesResponse,
  SaveNarrationCanvasStateCommand,
  SaveNarrationCanvasStateResponse,
  UpdateNarrationCanvasCommand,
} from './types';

type InvokeArgs = Record<string, unknown>;

export async function listNarrationCanvases(
  campaignId: string
): Promise<ListNarrationCanvasesResponse> {
  return invoke<ListNarrationCanvasesResponse>('list_narration_canvases', {
    campaign_id: campaignId,
  } as unknown as InvokeArgs);
}

export async function createNarrationCanvas(
  input: CreateNarrationCanvasCommand
): Promise<CreateNarrationCanvasResponse> {
  return invoke<CreateNarrationCanvasResponse>(
    'create_narration_canvas',
    input as unknown as InvokeArgs
  );
}

export async function getNarrationCanvas(canvasId: string): Promise<GetNarrationCanvasResponse> {
  return invoke<GetNarrationCanvasResponse>('get_narration_canvas', {
    canvas_id: canvasId,
  } as unknown as InvokeArgs);
}

export async function saveNarrationCanvasState(
  input: SaveNarrationCanvasStateCommand
): Promise<SaveNarrationCanvasStateResponse> {
  return invoke<SaveNarrationCanvasStateResponse>(
    'save_narration_canvas_state',
    input as unknown as InvokeArgs
  );
}

export async function renameNarrationCanvas(
  canvasId: string,
  input: UpdateNarrationCanvasCommand
): Promise<CreateNarrationCanvasResponse> {
  return invoke<CreateNarrationCanvasResponse>('rename_narration_canvas', {
    canvas_id: canvasId,
    ...input,
  } as unknown as InvokeArgs);
}

export async function deleteNarrationCanvas(input: DeleteNarrationCanvasCommand): Promise<void> {
  return invoke<void>('delete_narration_canvas', input as unknown as InvokeArgs);
}

export async function hydrateCanvasEntities(
  input: HydrateCanvasEntitiesCommand
): Promise<HydrateCanvasEntitiesResponse> {
  return invoke<HydrateCanvasEntitiesResponse>(
    'hydrate_canvas_entities',
    input as unknown as InvokeArgs
  );
}

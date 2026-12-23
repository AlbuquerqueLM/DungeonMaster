/* ============================================================================
   DungeonMaster — IPC Client de Envio de Imagens (Passo 36/50)
   Wrapper tipado para comandos IPC de projeção de overlays via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  ClearLiveImageOverlayCommand,
  ClearLiveImageOverlayResponse,
  ListRecentHandoutsCommand,
  ListRecentHandoutsResponse,
  PushLiveImageOverlayCommand,
  PushLiveImageOverlayResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------
   Projeta uma imagem overlay ao vivo para todos os clientes conectados.
   -------------------------------------------------------------------------- */

export async function pushLiveImageOverlay(
  input: PushLiveImageOverlayCommand
): Promise<PushLiveImageOverlayResponse> {
  return invoke<PushLiveImageOverlayResponse>(
    'push_live_image_overlay',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Limpa imediatamente o overlay de imagem ativo.
   -------------------------------------------------------------------------- */

export async function clearLiveImageOverlay(
  input: ClearLiveImageOverlayCommand
): Promise<ClearLiveImageOverlayResponse> {
  return invoke<ClearLiveImageOverlayResponse>(
    'clear_live_image_overlay',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Lista handouts recentes enviados na sessão da campanha.
   -------------------------------------------------------------------------- */

export async function listRecentHandouts(
  input: ListRecentHandoutsCommand
): Promise<ListRecentHandoutsResponse> {
  return invoke<ListRecentHandoutsResponse>('list_recent_handouts', input as unknown as InvokeArgs);
}

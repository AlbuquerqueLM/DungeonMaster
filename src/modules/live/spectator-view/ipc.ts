/* ============================================================================
   DungeonMaster — IPC Client de Visão do Espectador (Passo 34/50)
   Wrapper tipado para comandos IPC da janela secundária via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  CloseSpectatorWindowCommand,
  CloseSpectatorWindowResponse,
  GetSpectatorWindowStatusCommand,
  GetSpectatorWindowStatusResponse,
  OpenSpectatorWindowCommand,
  OpenSpectatorWindowResponse,
  SetLiveProjectionConfigCommand,
  SetLiveProjectionConfigResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------
   Abre janela secundária do espectador.
   -------------------------------------------------------------------------- */

export async function openSpectatorWindow(
  input: OpenSpectatorWindowCommand
): Promise<OpenSpectatorWindowResponse> {
  return invoke<OpenSpectatorWindowResponse>(
    'open_spectator_window',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Fecha janela do espectador.
   -------------------------------------------------------------------------- */

export async function closeSpectatorWindow(
  input: CloseSpectatorWindowCommand
): Promise<CloseSpectatorWindowResponse> {
  return invoke<CloseSpectatorWindowResponse>(
    'close_spectator_window',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Obtém status da janela do espectador.
   -------------------------------------------------------------------------- */

export async function getSpectatorWindowStatus(
  input: GetSpectatorWindowStatusCommand
): Promise<GetSpectatorWindowStatusResponse> {
  return invoke<GetSpectatorWindowStatusResponse>(
    'get_spectator_window_status',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Define configuração de projeção ao vivo.
   -------------------------------------------------------------------------- */

export async function setLiveProjectionConfig(
  input: SetLiveProjectionConfigCommand
): Promise<SetLiveProjectionConfigResponse> {
  return invoke<SetLiveProjectionConfigResponse>(
    'set_live_projection_state',
    input as unknown as InvokeArgs
  );
}

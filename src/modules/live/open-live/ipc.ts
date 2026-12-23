/* ============================================================================
   DungeonMaster — IPC Client de Live (Passo 32/50)
   Wrapper tipado para comandos IPC do servidor Live via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  GetLiveSessionStatusCommand,
  GetLiveSessionStatusResponse,
  KickLiveClientCommand,
  KickLiveClientResponse,
  StartLiveSessionCommand,
  StartLiveSessionResponse,
  StopLiveSessionCommand,
  StopLiveSessionResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------
   Inicia a sessão Live.
   Cria o servidor Axum na porta especificada, gera código de sessão e token.
   -------------------------------------------------------------------------- */

export async function startLiveSession(
  input: StartLiveSessionCommand
): Promise<StartLiveSessionResponse> {
  return invoke<StartLiveSessionResponse>('start_live_session', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------
   Encerra a sessão Live.
   Desconecta todos os WebSockets e libera a porta TCP.
   -------------------------------------------------------------------------- */

export async function stopLiveSession(
  input: StopLiveSessionCommand
): Promise<StopLiveSessionResponse> {
  return invoke<StopLiveSessionResponse>('stop_live_session', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------
   Obtém o status da sessão Live.
   -------------------------------------------------------------------------- */

export async function getLiveSessionStatus(
  input: GetLiveSessionStatusCommand
): Promise<GetLiveSessionStatusResponse> {
  return invoke<GetLiveSessionStatusResponse>(
    'get_live_session_status',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Desconecta um cliente Live específico.
   -------------------------------------------------------------------------- */

export async function kickLiveClient(
  input: KickLiveClientCommand
): Promise<KickLiveClientResponse> {
  return invoke<KickLiveClientResponse>('kick_live_client', input as unknown as InvokeArgs);
}

/* ============================================================================
   DungeonMaster — IPC Client de Envio de Mensagem (Passo 37/50)
   Wrapper tipado para comandos IPC de chat privado e broadcast via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  BroadcastLiveScreenAnnouncementCommand,
  BroadcastLiveScreenAnnouncementResponse,
  ClearLiveScreenAnnouncementCommand,
  ClearLiveScreenAnnouncementResponse,
  GetPrivateChatHistoryCommand,
  GetPrivateChatHistoryResponse,
  ListConnectedClientsCommand,
  ListConnectedClientsResponse,
  SendPrivateWhisperCommand,
  SendPrivateWhisperResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------
   Envia um sussurro privado (chat 1-para-1) para um cliente específico.
   -------------------------------------------------------------------------- */

export async function sendPrivateWhisperToClient(
  input: SendPrivateWhisperCommand
): Promise<SendPrivateWhisperResponse> {
  return invoke<SendPrivateWhisperResponse>(
    'send_private_whisper_to_client',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Transmite um anúncio visual na tela para todos os clientes conectados.
   -------------------------------------------------------------------------- */

export async function broadcastLiveScreenAnnouncement(
  input: BroadcastLiveScreenAnnouncementCommand
): Promise<BroadcastLiveScreenAnnouncementResponse> {
  return invoke<BroadcastLiveScreenAnnouncementResponse>(
    'broadcast_live_screen_announcement',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Remove imediatamente um anúncio de tela ativo.
   -------------------------------------------------------------------------- */

export async function clearLiveScreenAnnouncement(
  input: ClearLiveScreenAnnouncementCommand
): Promise<ClearLiveScreenAnnouncementResponse> {
  return invoke<ClearLiveScreenAnnouncementResponse>(
    'clear_live_screen_announcement',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Lista clientes conectados na sessão Live ativa.
   -------------------------------------------------------------------------- */

export async function listConnectedClients(
  input: ListConnectedClientsCommand
): Promise<ListConnectedClientsResponse> {
  return invoke<ListConnectedClientsResponse>(
    'list_connected_clients',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Obtém o histórico de chat privado com um cliente específico.
   -------------------------------------------------------------------------- */

export async function getPrivateChatHistory(
  input: GetPrivateChatHistoryCommand
): Promise<GetPrivateChatHistoryResponse> {
  return invoke<GetPrivateChatHistoryResponse>(
    'get_private_chat_history',
    input as unknown as InvokeArgs
  );
}

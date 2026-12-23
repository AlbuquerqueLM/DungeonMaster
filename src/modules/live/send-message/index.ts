/* ============================================================================
   DungeonMaster — Módulo Envio de Mensagem (Passo 37/50)
   ============================================================================ */

export type {
  LiveBannerStyle,
  ConnectedClientDto,
  PrivateChatMessageDto,
  SendPrivateWhisperCommand,
  SendPrivateWhisperResponse,
  BroadcastLiveScreenAnnouncementCommand,
  BroadcastLiveScreenAnnouncementResponse,
  ClearLiveScreenAnnouncementCommand,
  ClearLiveScreenAnnouncementResponse,
  ListConnectedClientsCommand,
  ListConnectedClientsResponse,
  GetPrivateChatHistoryCommand,
  GetPrivateChatHistoryResponse,
  ActiveScreenAnnouncement,
  BANNER_STYLES,
  DEFAULT_BANNER_STYLE,
  ANNOUNCEMENT_DURATION_PRESETS,
} from './types';

export {
  sendPrivateWhisperToClient,
  broadcastLiveScreenAnnouncement,
  clearLiveScreenAnnouncement,
  listConnectedClients,
  getPrivateChatHistory,
} from './ipc';

export { useSendMessageStore } from './store';

export { SendMessagePage } from './components';
export { LiveBroadcastBannerStage } from './components';

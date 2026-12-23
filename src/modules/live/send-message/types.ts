/* ============================================================================
   DungeonMaster — Tipos de Envio de Mensagem (Passo 37/50)
   Contratos TypeScript para chat privado (sussurros 1-para-1) e broadcast
   de anúncios na tela durante a sessão ao vivo.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Estilos de letreiro para broadcast visual.
   -------------------------------------------------------------------------- */

export type LiveBannerStyle =
  'ARCANE_SCROLL' | 'COMBAT_ALERT' | 'NARRATIVE_QUOTE' | 'SYSTEM_NOTICE';

export const BANNER_STYLES: { value: LiveBannerStyle; label: string; color: string }[] = [
  { value: 'ARCANE_SCROLL', label: 'Pergaminho Dourado', color: '#d4af37' },
  { value: 'COMBAT_ALERT', label: 'Alerta Carmesim', color: '#dc2626' },
  { value: 'NARRATIVE_QUOTE', label: 'Citação Cinematográfica', color: '#7c3aed' },
  { value: 'SYSTEM_NOTICE', label: 'Aviso do Sistema', color: '#06b6d4' },
];

export const DEFAULT_BANNER_STYLE: LiveBannerStyle = 'ARCANE_SCROLL';

/* --------------------------------------------------------------------------
   Cliente conectado na sessão Live.
   -------------------------------------------------------------------------- */

export interface ConnectedClientDto {
  client_id: string;
  display_name: string;
  is_authenticated: boolean;
}

/* --------------------------------------------------------------------------
   Mensagem privada no histórico (chat sussurro).
   -------------------------------------------------------------------------- */

export interface PrivateChatMessageDto {
  id: string;
  sender: string;
  message: string;
  timestamp: string;
  is_from_narrator: boolean;
}

/* --------------------------------------------------------------------------
   Comandos de entrada via IPC.
   -------------------------------------------------------------------------- */

export interface SendPrivateWhisperCommand {
  target_client_id: string;
  message_text: string;
  sender_alias: string | undefined;
}

export interface SendPrivateWhisperResponse {
  success: boolean;
  target_client_id: string;
  message_id: string;
  message: string;
}

export interface BroadcastLiveScreenAnnouncementCommand {
  message_text: string;
  banner_style: LiveBannerStyle;
  duration_seconds?: number;
}

export interface BroadcastLiveScreenAnnouncementResponse {
  success: boolean;
  announcement_id: string;
  message: string;
}

export interface ClearLiveScreenAnnouncementCommand {
  announcement_id: string | undefined;
}

export interface ClearLiveScreenAnnouncementResponse {
  success: boolean;
  announcement_id: string;
  message: string;
}

export interface ListConnectedClientsCommand {
  /* vazio por intenção: não requer parâmetros de entrada */
  _placeholder?: never;
}

export interface ListConnectedClientsResponse {
  clients: ConnectedClientDto[];
}

export interface GetPrivateChatHistoryCommand {
  client_id: string;
}

export interface GetPrivateChatHistoryResponse {
  client_id: string;
  messages: PrivateChatMessageDto[];
}

/* --------------------------------------------------------------------------
   Presets rápidos de duração para anúncios (segundos).
   -------------------------------------------------------------------------- */

export const ANNOUNCEMENT_DURATION_PRESETS: { label: string; seconds: number }[] = [
  { label: '5s', seconds: 5 },
  { label: '10s', seconds: 10 },
  { label: '15s', seconds: 15 },
  { label: '20s', seconds: 20 },
  { label: 'Manual', seconds: -1 },
];

/* --------------------------------------------------------------------------
   Estado do anúncio ativo (para renderização no cliente).
   -------------------------------------------------------------------------- */

export interface ActiveScreenAnnouncement {
  announcement_id: string;
  message_text: string;
  banner_style: LiveBannerStyle;
  color: string;
  sent_at: string;
}

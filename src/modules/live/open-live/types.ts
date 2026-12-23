/* ============================================================================
   DungeonMaster — Tipos de Live (Passo 32/50)
   Contratos TypeScript espelhando o backend Rust para o servidor
   HTTP/WebSocket embutido do Modo Live / VTT remoto.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Status da sessão Live.
   -------------------------------------------------------------------------- */

export type LiveSessionStatus = 'OFFLINE' | 'STARTING' | 'LIVE' | 'ERROR';

export const LIVE_SESSION_STATUSES: Record<LiveSessionStatus, { label: string; color: string }> = {
  OFFLINE: { label: 'Offline', color: '#6B7280' },
  STARTING: { label: 'Iniciando...', color: '#D97706' },
  LIVE: { label: 'Ao Vivo', color: '#10B981' },
  ERROR: { label: 'Erro', color: '#DC2626' },
};

/* --------------------------------------------------------------------------
   Cliente conectado à sessão Live.
   -------------------------------------------------------------------------- */

export interface LiveClient {
  id: string;
  display_name: string;
  ip_address: string;
  connected_at: string;
  last_heartbeat: string | null;
  authenticated: boolean;
}

/* --------------------------------------------------------------------------
   Configuração do servidor Live.
   -------------------------------------------------------------------------- */

export interface LiveServerConfig {
  port: number;
  enable_public_tunnel: boolean;
  session_code: string;
  session_token: string;
  local_ip: string | null;
  public_url: string | null;
}

/* --------------------------------------------------------------------------
   Status da sessão Live para o frontend.
   -------------------------------------------------------------------------- */

export interface LiveSessionStatusDto {
  status: LiveSessionStatus;
  local_url: string | null;
  lan_url: string | null;
  public_url: string | null;
  session_code: string | null;
  session_token: string | null;
  clients: LiveClient[];
  error_message: string | null;
}

/* --------------------------------------------------------------------------
   Comandos de entrada via IPC.
   -------------------------------------------------------------------------- */

export interface StartLiveSessionCommand {
  campaign_id: string;
  port: number;
  enable_public_tunnel: boolean;
}

export interface StartLiveSessionResponse {
  success: boolean;
  status: LiveSessionStatus;
  session_code: string | null;
  session_token: string | null;
  local_url: string | null;
  lan_url: string | null;
  public_url: string | null;
  error_message: string | null;
}

export type StopLiveSessionCommand = Record<string, never>;

export interface StopLiveSessionResponse {
  success: boolean;
}

export type GetLiveSessionStatusCommand = Record<string, never>;

export interface GetLiveSessionStatusResponse {
  status: LiveSessionStatusDto;
}

export interface KickLiveClientCommand {
  client_id: string;
}

export interface KickLiveClientResponse {
  success: boolean;
}

/* --------------------------------------------------------------------------
   Mensagem de identificação do cliente WebSocket.
   -------------------------------------------------------------------------- */

export interface ClientIdentifyMessage {
  display_name: string;
  session_code: string;
}

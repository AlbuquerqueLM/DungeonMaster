/* ============================================================================
   DungeonMaster — Live Client Socket (Passo 35/50)
   Gerenciador de WebSocket com reconexão automática (exponential backoff)
   e envio de mensagens tipadas conforme o protocolo LiveEnvelope.
   ============================================================================ */

import type { DownstreamMessage, UpstreamMessage, LiveClientRole, LiveSocketState } from './types';

type MessageHandler = (msg: DownstreamMessage) => void;
type StateChangeHandler = (state: LiveSocketState) => void;

const WS_URL =
  (window.location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + window.location.host + '/ws';

const INITIAL_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 10000;
const HEARTBEAT_INTERVAL_MS = 15000;
const HEARTBEAT_TIMEOUT_MS = 30000;

export class LiveSocket {
  private ws: WebSocket | null = null;
  private handlers: MessageHandler[] = [];
  private stateHandlers: StateChangeHandler[] = [];
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private heartbeatTimeoutTimer: number | null = null;
  private pendingPing = false;

  private state: LiveSocketState = {
    connected: false,
    connecting: false,
    reconnecting: false,
    authenticated: false,
    client_id: null,
    display_name: null,
    session_code: null,
    role: null,
    last_ping: null,
    last_pong: null,
    error: null,
  };

  private sessionCode: string | null = null;
  private displayName: string | null = null;

  constructor(onMessage: MessageHandler, onStateChange: StateChangeHandler) {
    this.handlers.push(onMessage);
    this.stateHandlers.push(onStateChange);
  }

  /* --------------------------------------------------------------------------
     Ciclo de vida da conexão.
     -------------------------------------------------------------------------- */

  connect(displayName: string, sessionCode: string): void {
    this.displayName = displayName;
    this.sessionCode = sessionCode;

    if (this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    this.setState({
      connecting: true,
      reconnecting: true,
      error: null,
    });

    this.openSocket();
  }

  private openSocket(): void {
    try {
      this.ws = new WebSocket(WS_URL);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.setState({
          connected: true,
          connecting: false,
          reconnecting: false,
          error: null,
        });

        // Envia handshake de identificação imediatamente.
        this.send({
          type: 'CLIENT_IDENTIFY',
          payload: {
            display_name: this.displayName ?? 'Jogador',
            session_code: this.sessionCode ?? '',
          },
        });

        this.startHeartbeat();
      };

      this.ws.onmessage = (event: MessageEvent) => {
        try {
          const parsed = JSON.parse(event.data) as DownstreamMessage;
          this.handlers.forEach((h) => h(parsed));

          // Atualiza o estado de autenticação com base nas mensagens do servidor.
          if (parsed.type === 'AUTH_OK') {
            this.setState({
              authenticated: true,
              client_id: parsed.payload.client_id,
              role: parsed.payload.role,
            });
          } else if (parsed.type === 'SESSION_WELCOME') {
            this.setState({
              authenticated: true,
              role: parsed.payload.role,
            });
          }
        } catch (e) {
          console.error('Erro ao processar mensagem WebSocket:', e);
        }
      };

      this.ws.onclose = () => {
        this.ws = null;
        this.stopHeartbeat();
        this.setState({
          connected: false,
          connecting: false,
          authenticated: false,
          client_id: null,
          display_name: null,
          session_code: null,
          role: null,
          last_ping: null,
          last_pong: null,
        });
        this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        this.setState({ error: 'Erro de conexão WebSocket' });
      };
    } catch {
      this.setState({ error: 'Não foi possível criar conexão WebSocket' });
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    const delay = Math.min(
      INITIAL_BACKOFF_MS * Math.pow(2, this.reconnectAttempts),
      MAX_BACKOFF_MS
    );

    this.reconnectAttempts++;
    this.setState({ reconnecting: true });

    this.reconnectTimer = window.setTimeout(() => {
      this.openSocket();
    }, delay);
  }

  /* --------------------------------------------------------------------------
     Envio de mensagens.
     -------------------------------------------------------------------------- */

  send(msg: UpstreamMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else {
      console.warn('WebSocket não conectado, mensagem descartada:', msg.type);
    }
  }

  sendIdentify(displayName: string, sessionCode: string): void {
    this.displayName = displayName;
    this.sessionCode = sessionCode;
    this.send({
      type: 'CLIENT_IDENTIFY',
      payload: { display_name: displayName, session_code: sessionCode },
    });
  }

  sendMoveToken(
    battleId: string,
    combatantId: string,
    targetGridX: number,
    targetGridY: number
  ): void {
    this.send({
      type: 'REQUEST_MOVE_TOKEN',
      payload: {
        battle_id: battleId,
        combatant_id: combatantId,
        target_grid_x: targetGridX,
        target_grid_y: targetGridY,
      },
    });
  }

  sendChatReply(message: string): void {
    this.send({
      type: 'SEND_CHAT_REPLY',
      payload: { message },
    });
  }

  sendRequestMoveToken(
    battleId: string,
    combatantId: string,
    targetGridX: number,
    targetGridY: number
  ): void {
    this.send({
      type: 'REQUEST_MOVE_TOKEN',
      payload: {
        battle_id: battleId,
        combatant_id: combatantId,
        target_grid_x: targetGridX,
        target_grid_y: targetGridY,
      },
    });
  }

  sendPing(): void {
    if (this.pendingPing) return;
    this.pendingPing = true;
    this.lastPingTime = Date.now();
    this.send({ type: 'PING', payload: { timestamp: this.lastPingTime.toString() } });
  }

  private lastPingTime = 0;

  /* --------------------------------------------------------------------------
     Heartbeat.
     -------------------------------------------------------------------------- */

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => this.sendPing(), HEARTBEAT_INTERVAL_MS);
    this.heartbeatTimeoutTimer = window.setTimeout(() => {
      if (this.pendingPing) {
        // Sem resposta do servidor — força reconexão.
        this.ws?.close();
      }
    }, HEARTBEAT_TIMEOUT_MS);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearTimeout(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.heartbeatTimeoutTimer) {
      clearTimeout(this.heartbeatTimeoutTimer);
      this.heartbeatTimeoutTimer = null;
    }
    this.pendingPing = false;
  }

  /* --------------------------------------------------------------------------
     Estado público.
     -------------------------------------------------------------------------- */

  getState(): LiveSocketState {
    return { ...this.state };
  }

  private setState(partial: Partial<LiveSocketState>): void {
    this.state = { ...this.state, ...partial };
    this.stateHandlers.forEach((h) => h(this.state));
  }

  onStateChange(handler: StateChangeHandler): () => void {
    this.stateHandlers.push(handler);
    return () => {
      this.stateHandlers = this.stateHandlers.filter((h) => h !== handler);
    };
  }

  isAuthenticated(): boolean {
    return this.state.authenticated;
  }

  getClientId(): string | null {
    return this.state.client_id;
  }

  getRole(): LiveClientRole | null {
    return this.state.role;
  }

  dispose(): void {
    this.stopHeartbeat();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
    this.handlers = [];
    this.stateHandlers = [];
  }
}

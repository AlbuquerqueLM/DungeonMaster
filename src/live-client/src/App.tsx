/* ============================================================================
   DungeonMaster — Live Client App (Passo 35/50)
   Componente raiz da aplicação web dos jogadores.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { LiveSocket } from './socket';
import { useLiveSocketStore } from './store/useLiveSocketStore';
import type {
  ActiveImageOverlay,
  ActiveScreenAnnouncement,
  DownstreamMessage,
  LiveSocketState,
  PlayerSheetSyncPayload,
  ProjectionScene,
  SanitizedBattleState,
  TurnMovementBudgetDto,
} from './types';
import { PlayerIdentificationGate } from './components/PlayerIdentificationGate';
import { SpectatorViewport } from './components/SpectatorViewport';
import { PlayerHUD } from './components/PlayerHUD';
import { ReconnectionBanner } from './components/ReconnectionBanner';
import { LiveMediaOverlayStage } from './components/LiveMediaOverlayStage';
import { LiveBroadcastBannerStage } from '../../modules/live/send-message/components/LiveBroadcastBannerStage';
import { PlayerWhisperDrawer } from './components/PlayerWhisperDrawer';
import { TurnMovementBanner } from './components/TurnMovementBanner';
import { TokenMovementController } from './components/TokenMovementController';
import { PlayerCharacterSheetDrawer } from './components/PlayerCharacterSheetDrawer';

export default function App() {
  const [socket, setSocket] = useState<LiveSocket | null>(null);
  const [socketState, setSocketState] = useState<LiveSocketState | null>(null);
  const [identifyError, setIdentifyError] = useState<string | null>(null);
  const [isIdentifying, setIdentifying] = useState(false);
  const [activeOverlay, setActiveOverlay] = useState<ActiveImageOverlay | null>(null);
  const [activeAnnouncement, setActiveAnnouncement] = useState<ActiveScreenAnnouncement | null>(
    null
  );
  const [privateMessages, setPrivateMessages] = useState<
    Array<{ id: string; sender: string; message: string; timestamp: string }>
  >([]);
  const [turnMovementBudget, setTurnMovementBudget] = useState<TurnMovementBudgetDto | null>(null);
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [playerSheetData, setPlayerSheetData] = useState<Record<string, unknown> | null>(null);
  const [playerSheetSystemType, setPlayerSheetSystemType] = useState<string | null>(null);

  const { session, setSession, setBattleState, setScene, reset } = useLiveSocketStore((s) => ({
    session: s.session,
    setSession: s.setSession,
    setBattleState: s.setBattleState,
    setScene: s.setScene,
    reset: s.reset,
  }));

  const handleMessage = useCallback(
    (msg: DownstreamMessage) => {
      switch (msg.type) {
        case 'SESSION_WELCOME': {
          const { campaign_id, campaign_name, full_state_sync } = msg.payload;
          setSession({
            campaign_id,
            campaign_name,
            active_scene: full_state_sync.scene_type as ProjectionScene,
            current_round: full_state_sync.current_round,
            current_turn_index: full_state_sync.current_turn_index,
            active_combatant_id: full_state_sync.active_combatant_id,
          });
          setBattleState({
            combatants: full_state_sync.combatants,
            fog_of_war: full_state_sync.fog_of_war,
            expired_log_entries: [],
            current_round: full_state_sync.current_round,
            current_turn_index: full_state_sync.current_turn_index,
          });
          break;
        }
        case 'SCENE_CHANGED': {
          const { scene_type, sanitized_data } = msg.payload;
          setScene(scene_type as ProjectionScene);
          if (scene_type === 'ACTIVE_BATTLE' && sanitized_data) {
            setBattleState(sanitized_data as unknown as SanitizedBattleState);
          }
          break;
        }
        case 'BATTLE_DELTA_UPDATE': {
          const { data } = msg.payload;
          setBattleState(data as unknown as SanitizedBattleState);
          // Se for movimento de token, atualizar o orçamento de movimento.
          if ((data as Record<string, unknown>).event_type === 'TOKEN_MOVED') {
            const deltaData = (data as Record<string, unknown>).data as Record<string, unknown>;
            const combatantId = deltaData.combatant_id as string;
            const movementUsed = (deltaData.movement_used as number) ?? 0;
            setTurnMovementBudget((prev) => {
              if (!prev || prev.combatant_id !== combatantId) return prev;
              return {
                ...prev,
                movement_used_in_turn: movementUsed,
              };
            });
          }
          break;
        }
        case 'MEDIA_OVERLAY_PUSH': {
          const { overlay_id, media_path, config } = msg.payload;
          const overlay: ActiveImageOverlay = {
            overlay_id,
            media_path,
            config: config ?? {
              title_caption: undefined,
              transition_type: 'FADE',
              transition_duration_ms: 600,
              display_mode: 'MANUAL',
              duration_seconds: undefined,
              backdrop_opacity: 0.6,
            },
            sent_at: new Date().toISOString(),
          };
          setActiveOverlay(overlay);
          break;
        }
        case 'MEDIA_OVERLAY_CLEAR': {
          setActiveOverlay(null);
          break;
        }
        case 'BROADCAST_BANNER': {
          const { banner_id, text, color_hex, duration_ms } = msg.payload;
          const announcement: ActiveScreenAnnouncement = {
            announcement_id: banner_id,
            message_text: text,
            banner_style: 'ARCANE_SCROLL',
            color: color_hex,
            sent_at: new Date().toISOString(),
          };
          setActiveAnnouncement(announcement);
          // Se duração for 0, o servidor está pedindo para limpar.
          if (duration_ms === 0) {
            setTimeout(() => setActiveAnnouncement(null), 500);
          }
          break;
        }
        case 'CHAT_PRIVATE_MESSAGE': {
          const { message_id, sender, message, timestamp } = msg.payload;
          setPrivateMessages((prev) => [...prev, { id: message_id, sender, message, timestamp }]);
          break;
        }
        case 'ROLE_AND_SHEET_UPDATED': {
          const { role, assigned_sheet_id } = msg.payload;
          setIsMyTurn(role === 'PLAYER_OWNER' && !!assigned_sheet_id);
          break;
        }
        case 'PLAYER_SHEET_SYNC': {
          const { system_type, system_data_json } = msg.payload as PlayerSheetSyncPayload;
          setPlayerSheetSystemType(system_type);
          setPlayerSheetData(system_data_json);
          break;
        }
        case 'MOVE_REJECTED': {
          const { remaining_movement } = msg.payload;
          setTurnMovementBudget((prev) =>
            prev
              ? {
                  ...prev,
                  movement_used_in_turn: prev.max_movement_per_turn - remaining_movement,
                }
              : null
          );
          break;
        }
        case 'ERROR': {
          const { message } = msg.payload;
          setIdentifyError(message || 'Erro desconhecido do servidor');
          break;
        }
      }
    },
    [setSession, setBattleState, setScene]
  );

  useEffect(() => {
    const liveSocket = new LiveSocket(handleMessage, (state) => {
      setSocketState(state);
    });
    setSocket(liveSocket);
    return () => {
      liveSocket.dispose();
    };
  }, [handleMessage]);

  const handleIdentify = async (displayName: string, sessionCode: string) => {
    setIdentifyError(null);
    setIdentifying(true);
    try {
      if (!socket) throw new Error('Socket não inicializado');
      socket.connect(displayName, sessionCode);
    } catch (e) {
      setIdentifyError(e instanceof Error ? e.message : 'Erro ao identificar');
    } finally {
      setIdentifying(false);
    }
  };

  if (!socket) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#0a0a0a] p-4">
        <div className="w-full max-w-md">
          <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-6 text-center">
            <div className="mb-3 h-8 w-8 animate-pulse rounded-full bg-[#0a0a0a]" />
            <p className="text-sm text-dm-muted">Conectando ao servidor…</p>
          </div>
        </div>
      </div>
    );
  }

  const state = socketState ?? socket.getState();

  if (!state.authenticated) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#0a0a0a] p-4">
        <div className="w-full max-w-md">
          <PlayerIdentificationGate
            onIdentify={handleIdentify}
            error={identifyError}
            isIdentifying={isIdentifying}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col bg-[#0a0a0a]">
      <div className="flex h-12 items-center justify-between border-b border-[#2d2d3a] bg-[#17171e] px-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 animate-pulse rounded-full bg-[#22c55e]" />
            <span className="text-dm-primary text-xs font-medium">Conectado ao servidor</span>
          </div>
          <span className="text-xs text-dm-muted">
            {session.campaign_name || 'Campanha'} •
            {session.active_scene === 'ACTIVE_BATTLE'
              ? `Rodada ${session.current_round ?? '—'}`
              : sceneLabel(session.active_scene)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-dm-muted">
            {state.role === 'PLAYER_OWNER' ? 'Sua Ficha' : 'Espectador'}
          </span>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <SpectatorViewport
          scene={session.active_scene}
          combatants={session.combatants}
          activeCombatantId={session.active_combatant_id}
        />
      </div>

      <div className="flex h-14 items-center justify-between border-t border-[#2d2d3a] bg-[#17171e] px-4">
        <div className="flex items-center gap-4">
          <span className="text-dm-secondary text-xs">DungeonMaster Live • v1.0</span>
        </div>
        <div className="flex items-center gap-3">
          <PlayerHUD
            role={state.role}
            sessionCode={session.campaign_id}
            onDisconnect={() => {
              socket.dispose();
              reset();
              window.location.reload();
            }}
          />
        </div>
      </div>

      {!state.connected && (
        <div className="absolute left-1/2 top-4 z-50 -translate-x-1/2">
          <ReconnectionBanner />
        </div>
      )}

      {/* Overlay de imagem ao vivo (handout, retrato, carta, etc.) */}
      {activeOverlay && (
        <LiveMediaOverlayStage overlay={activeOverlay} onRemove={() => setActiveOverlay(null)} />
      )}

      {/* Anúncio de broadcast na tela (letreiro estilizado) */}
      {activeAnnouncement && (
        <LiveBroadcastBannerStage
          announcement={activeAnnouncement}
          onRemove={() => setActiveAnnouncement(null)}
        />
      )}

      {/* Gaveta de chat privado (sussurros do narrador) */}
      <PlayerWhisperDrawer messages={privateMessages} onClose={() => setPrivateMessages([])} />

      {/* Banner de turno quando é o turno do personagem do jogador */}
      {isMyTurn && turnMovementBudget && (
        <TurnMovementBanner budget={turnMovementBudget} onRemove={() => setIsMyTurn(false)} />
      )}

      {/* Controle de arrasto de token durante o próprio turno */}
      {isMyTurn && turnMovementBudget && (
        <TokenMovementController budget={turnMovementBudget} onRemove={() => setIsMyTurn(false)} />
      )}

      {/* Drawer da ficha do personagem (apenas para PLAYER_OWNER) */}
      {state.role === 'PLAYER_OWNER' && (
        <PlayerCharacterSheetDrawer
          isOpen={state.role === 'PLAYER_OWNER'}
          onClose={() => {}}
          sheetData={playerSheetData}
          systemType={playerSheetSystemType}
        />
      )}
    </div>
  );
}

function sceneLabel(scene: ProjectionScene): string {
  if (typeof scene === 'string') {
    const labels: Record<string, string> = {
      AUTO_FOLLOW_GM: 'Espelhamento Automático',
      LOCKED_COVER: 'Tela de Capa',
      WORLD_MAP: 'Mapa Mundi',
      ACTIVE_BATTLE: 'Batalha Atual',
    };
    return labels[scene] ?? scene;
  }
  return scene.kind === 'REGIONAL_MAP' ? `Mapa Regional (${scene.map_id})` : scene.kind;
}

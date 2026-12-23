/* ============================================================================
   DungeonMaster — Live Client App (Passo 35/50)
   Componente raiz da aplicação web dos jogadores.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { LiveSocket } from './socket';
import { useLiveSocketStore } from './store/useLiveSocketStore';
import type {
  DownstreamMessage,
  ProjectionScene,
} from './types';
import { PlayerIdentificationGate } from './components/PlayerIdentificationGate';
import { SpectatorViewport } from './components/SpectatorViewport';
import { PlayerHUD } from './components/PlayerHUD';
import { ReconnectionBanner } from './components/ReconnectionBanner';

export default function App() {
  const [socket, setSocket] = useState<LiveSocket | null>(null);
  const [identifyError, setIdentifyError] = useState<string | null>(null);
  const [isIdentifying, setIdentifying] = useState(false);

  const {
    session,
    setSession,
    setBattleState,
    setScene,
    setProjectionConfig,
    reset,
  } = useLiveSocketStore((s) => ({
    session: s.session,
    setSession: s.setSession,
    setBattleState: s.setBattleState,
    setScene: s.setScene,
    setProjectionConfig: s.setProjectionConfig,
    reset: s.reset,
  }));

  const handleMessage = useCallback((msg: DownstreamMessage) => {
    switch (msg.type) {
      case 'SESSION_WELCOME': {
        const {
          campaign_id,
          campaign_name,
          full_state_sync,
        } = msg.payload;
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
        break;
      }
      case 'ERROR': {
        const { message } = msg.payload;
        setIdentifyError(message || 'Erro desconhecido do servidor');
        break;
      }
    }
  }, [setSession, setBattleState, setScene]);

  const handleIdentify = async (
    displayName: string,
    sessionCode: string
  ) => {
    setIdentifyError(null);
    setIdentifying(true);
    try {
      if (!socket) throw new Error('Socket não inicializado');
      socket.sendIdentify(displayName, sessionCode);
      await new Promise((r) => setTimeout(r, 800));
    } catch (e) {
      setIdentifyError(e instanceof Error ? e.message : 'Erro ao identificar');
    } finally {
      setIdentifying(false);
    }
  };

  if (!socket) {
    return (
      <div className="h-full w-full bg-[#0a0a0a] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-dm-bg-interactive rounded border border-dm-border-subtle p-6 text-center">
            <div className="w-8 h-8 rounded-full bg-[#0a0a0a] animate-pulse mb-3" />
            <p className="text-dm-muted text-sm">Conectando ao servidor…</p>
          </div>
        </div>
      </div>
    );
  }

  const socketState = socket.getState();

  if (!socketState.authenticated) {
    return (
      <div className="h-full w-full bg-[#0a0a0a] flex flex-col items-center justify-center p-4">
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
    <div className="h-full w-full bg-[#0a0a0a] flex flex-col">
      <div className="h-12 bg-[#17171e] border-b border-[#2d2d3a] flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#22c55e] animate-pulse" />
            <span className="text-xs text-dm-primary font-medium">
              Conectado ao servidor
            </span>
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
            {session.active_scene === 'PLAYER_SHEET_SYNC'
              ? 'Sua Ficha'
              : 'Espectador'}
          </span>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden">
        <SpectatorViewport
          scene={session.active_scene}
          combatants={session.combatants}
          activeCombatantId={session.active_combatant_id}
        />
      </div>

      <div className="h-14 bg-[#17171e] border-t border-[#2d2d3a] flex items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <span className="text-xs text-dm-secondary">
            DungeonMaster Live • v1.0
          </span>
        </div>
        <div className="flex items-center gap-3">
          <PlayerHUD
            role={socketState.role}
            sessionCode={session.campaign_id}
            onDisconnect={() => {
              socket.dispose();
              reset();
              window.location.reload();
            }}
          />
        </div>
      </div>

      {!socketState.connected && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50">
          <ReconnectionBanner />
        </div>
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

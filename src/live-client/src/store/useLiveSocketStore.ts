/* ============================================================================
   DungeonMaster — Live Client Store (Passo 35/50)
   Zustand store para o estado da sessão ao vivo do jogador.
   Consome mensagens do WebSocket e mantém o estado sincronizado.
   ============================================================================ */

import { create } from 'zustand';
import type {
  LiveSessionState,
  SanitizedBattleState,
  SanitizedMapState,
  ProjectionScene,
} from '../types';

export interface LiveClientStore {
  // Estado da sessão
  session: LiveSessionState;

  // Ações
  setSession: (session: Partial<LiveSessionState>) => void;
  setBattleState: (state: SanitizedBattleState) => void;
  setMapState: (state: SanitizedMapState) => void;
  setScene: (scene: ProjectionScene) => void;
  setProjectionConfig: (config: {
    syncGmCamera: boolean;
    showInitiativeBar: boolean;
    enemyHpVisibility: 'HIDDEN' | 'HEALTH_STATUS_BAR_ONLY' | 'EXACT_NUMBERS';
  }) => void;
  reset: () => void;
}

const initialSession: LiveSessionState = {
  campaign_id: null,
  campaign_name: null,
  active_scene: 'LOCKED_COVER',
  sync_gm_camera: false,
  show_initiative_bar: true,
  enemy_hp_visibility: 'HEALTH_STATUS_BAR_ONLY',
  current_round: null,
  current_turn_index: null,
  active_combatant_id: null,
  combatants: [],
  fog_of_war: null,
  connected_clients: 0,
};

export const useLiveSocketStore = create<LiveClientStore>((set) => ({
  session: initialSession,

  setSession: (session) =>
    set((state) => ({
      session: { ...state.session, ...session },
    })),

  setBattleState: (state) =>
    set((s) => ({
      session: {
        ...s.session,
        combatants: state.combatants,
        current_round: state.current_round,
        current_turn_index: state.current_turn_index,
      },
    })),

  setMapState: () =>
    set((s) => ({
      session: {
        ...s.session,
        // fog_of_war não existe em SanitizedMapState, é armazenado separadamente
      },
    })),
  setScene: (scene: ProjectionScene) =>
    set((s) => ({
      session: {
        ...s.session,
        active_scene: scene,
      },
    })),
  setCamera: () =>
    set((s) => ({
      session: {
        ...s.session,
        // Camera state stored separately if needed
      },
    })),
  setProjectionConfig: (config) =>
    set((s) => ({
      session: {
        ...s.session,
        sync_gm_camera: config.syncGmCamera,
        show_initiative_bar: config.showInitiativeBar,
        enemy_hp_visibility: config.enemyHpVisibility,
      },
    })),
  reset: () => set({ session: initialSession }),
}));

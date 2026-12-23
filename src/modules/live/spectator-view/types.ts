/* ============================================================================
   DungeonMaster — Tipos de Visão do Espectador (Passo 34/50)
   Contratos TypeScript para a janela secundária e painel de controle
   de transmissão ao vivo (Modo Espectador / VTT).
   ============================================================================ */

/* --------------------------------------------------------------------------
   Cena de projeção ao vivo.
   -------------------------------------------------------------------------- */

export type ProjectionScene =
  | 'AUTO_FOLLOW_GM'
  | 'LOCKED_COVER'
  | 'WORLD_MAP'
  | { kind: 'REGIONAL_MAP'; map_id: string }
  | 'ACTIVE_BATTLE';

export const PROJECTION_SCENES: Record<string, { label: string }> = {
  AUTO_FOLLOW_GM: { label: 'Espelhamento Automático (Segue o Mestre)' },
  LOCKED_COVER: { label: 'Tela de Capa / Pausa' },
  WORLD_MAP: { label: 'Mapa Mundi' },
  REGIONAL_MAP: { label: 'Mapa Regional' },
  ACTIVE_BATTLE: { label: 'Batalha Atual' },
};

/* --------------------------------------------------------------------------
   Configuração de projeção ao vivo.
   -------------------------------------------------------------------------- */

export interface LiveProjectionConfigDto {
  active_scene: ProjectionScene;
  sync_gm_camera: boolean;
  show_initiative_bar: boolean;
  enemy_hp_visibility: 'HIDDEN' | 'HEALTH_STATUS_BAR_ONLY' | 'EXACT_NUMBERS';
}

/* --------------------------------------------------------------------------
   Comandos de entrada via IPC.
   -------------------------------------------------------------------------- */

export interface OpenSpectatorWindowCommand {
  target_monitor_index: number | null;
  fullscreen: boolean;
}

export interface OpenSpectatorWindowResponse {
  success: boolean;
  window_label: string;
  message: string;
}

export type CloseSpectatorWindowCommand = Record<string, never>;

export interface CloseSpectatorWindowResponse {
  success: boolean;
}

export type GetSpectatorWindowStatusCommand = Record<string, never>;

export interface GetSpectatorWindowStatusResponse {
  is_open: boolean;
  monitor_index: number | null;
  available_monitors: string[];
}

export interface SetLiveProjectionConfigCommand {
  projection_config: LiveProjectionConfigDto;
}

export interface SetLiveProjectionConfigResponse {
  success: boolean;
}

/* --------------------------------------------------------------------------
   Monitor do sistema.
   -------------------------------------------------------------------------- */

export interface MonitorInfo {
  index: number;
  name: string;
  is_primary: boolean;
}

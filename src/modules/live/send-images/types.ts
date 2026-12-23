/* ============================================================================
   DungeonMaster — Tipos de Envio de Imagens (Passo 36/50)
   Contratos TypeScript para projeção de overlays de imagem ao vivo
   na Visão do Espectador e navegadores conectados na Live.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Configuração cinematográfica de overlay (espelha o backend Rust).
   -------------------------------------------------------------------------- */

export type LiveImageTransitionType =
  'NONE' | 'FADE' | 'DRAMATIC_ZOOM' | 'SLIDE_UP' | 'PARCHMENT_UNROLL';

export type LiveImageDisplayMode = 'TIMED' | 'MANUAL';

export interface LiveImageOverlayConfigDto {
  title_caption: string | undefined;
  transition_type: LiveImageTransitionType;
  transition_duration_ms: number;
  display_mode: LiveImageDisplayMode;
  duration_seconds: number | undefined;
  backdrop_opacity: number;
}

export const DEFAULT_IMAGE_OVERLAY_CONFIG: LiveImageOverlayConfigDto = {
  title_caption: undefined,
  transition_type: 'FADE',
  transition_duration_ms: 600,
  display_mode: 'MANUAL',
  duration_seconds: undefined,
  backdrop_opacity: 0.6,
};

export interface ActiveImageOverlay {
  overlay_id: string;
  media_path: string;
  config: LiveImageOverlayConfigDto;
  sent_at: string;
}

/* --------------------------------------------------------------------------
   Handout recente (histórico para reexibição).
   -------------------------------------------------------------------------- */

export interface RecentHandoutEntry {
  overlay_id: string;
  media_path: string;
  title_caption: string | undefined;
  sent_at: string;
}

/* --------------------------------------------------------------------------
   Comandos de entrada via IPC.
   -------------------------------------------------------------------------- */

export interface PushLiveImageOverlayCommand {
  file_path: string | undefined;
  media_path: string | undefined;
  overlay_id: string | undefined;
  config: LiveImageOverlayConfigDto | undefined;
}

export interface PushLiveImageOverlayResponse {
  success: boolean;
  overlay_id: string;
  media_path: string;
  message: string;
}

export interface ClearLiveImageOverlayCommand {
  overlay_id: string | undefined;
}

export interface ClearLiveImageOverlayResponse {
  success: boolean;
  overlay_id: string;
  message: string;
}

export interface ListRecentHandoutsCommand {
  campaign_id: string;
  limit: number | undefined;
}

export interface ListRecentHandoutsResponse {
  handouts: RecentHandoutEntry[];
}

/* --------------------------------------------------------------------------
   Presets rápidos de duração (segundos).
   -------------------------------------------------------------------------- */

export const DURATION_PRESETS: { label: string; seconds: number }[] = [
  { label: '5s', seconds: 5 },
  { label: '10s', seconds: 10 },
  { label: '15s', seconds: 15 },
  { label: '30s', seconds: 30 },
];

/* --------------------------------------------------------------------------
   Opções de transição.
   -------------------------------------------------------------------------- */

export const TRANSITION_OPTIONS: { value: LiveImageTransitionType; label: string }[] = [
  { value: 'NONE', label: 'Corte Seco' },
  { value: 'FADE', label: 'Fade Suave' },
  { value: 'DRAMATIC_ZOOM', label: 'Zoom Dramático' },
  { value: 'SLIDE_UP', label: 'Deslizar para Cima' },
  { value: 'PARCHMENT_UNROLL', label: 'Pergaminho' },
];

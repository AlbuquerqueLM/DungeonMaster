/* ============================================================================
   DungeonMaster — Store de Envio de Imagens (Passo 36/50)
   Zustand store para o estado de overlays de imagem ativos e histórico
   de handouts da sessão Live.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  ActiveImageOverlay,
  LiveImageOverlayConfigDto,
  PushLiveImageOverlayCommand,
  RecentHandoutEntry,
} from './types';
import { clearLiveImageOverlay, listRecentHandouts, pushLiveImageOverlay } from './ipc';
import { DEFAULT_IMAGE_OVERLAY_CONFIG } from './types';

export interface SendImagesStore {
  activeOverlay: ActiveImageOverlay | null;
  recentHandouts: RecentHandoutEntry[];
  isLoading: boolean;
  error: string | null;
  countdownSeconds: number | null;

  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setActiveOverlay: (overlay: ActiveImageOverlay | null) => void;
  setCountdown: (seconds: number | null) => void;

  pushLiveImageOverlay: (input: PushLiveImageOverlayCommand) => Promise<void>;
  clearLiveImageOverlay: (overlayId: string | undefined) => Promise<void>;
  fetchRecentHandouts: (campaignId: string) => Promise<void>;
  replayHandout: (handout: RecentHandoutEntry) => Promise<void>;
}

export const useSendImagesStore = create<SendImagesStore>()(
  immer((set) => ({
    activeOverlay: null,
    recentHandouts: [],
    isLoading: false,
    error: null,
    countdownSeconds: null,

    setLoading: (loading) => set({ isLoading: loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),
    setActiveOverlay: (overlay) => set({ activeOverlay: overlay }),
    setCountdown: (seconds) => set({ countdownSeconds: seconds }),

    pushLiveImageOverlay: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const config: LiveImageOverlayConfigDto = {
          ...DEFAULT_IMAGE_OVERLAY_CONFIG,
          ...input.config,
        };
        const command: PushLiveImageOverlayCommand = {
          file_path: input.file_path,
          media_path: input.media_path,
          overlay_id: input.overlay_id,
          config,
        };
        const response = await pushLiveImageOverlay(command);
        if (response.success) {
          const overlay: ActiveImageOverlay = {
            overlay_id: response.overlay_id,
            media_path: response.media_path,
            config,
            sent_at: new Date().toISOString(),
          };
          set((state) => ({
            activeOverlay: overlay,
            recentHandouts: [
              {
                overlay_id: response.overlay_id,
                media_path: response.media_path,
                title_caption: config.title_caption,
                sent_at: overlay.sent_at,
              },
              ...state.recentHandouts,
            ].slice(0, 50),
            isLoading: false,
          }));

          if (config.display_mode === 'TIMED' && config.duration_seconds) {
            let remaining = config.duration_seconds;
            set({ countdownSeconds: remaining });
            const interval = setInterval(() => {
              remaining -= 1;
              set({ countdownSeconds: remaining });
              if (remaining <= 0) {
                clearInterval(interval);
                set({ countdownSeconds: null, activeOverlay: null });
              }
            }, 1000);
          }
        } else {
          set({
            error: response.message || 'Erro ao projetar imagem',
            isLoading: false,
          });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao projetar imagem',
          isLoading: false,
        });
        throw err;
      }
    },

    clearLiveImageOverlay: async (overlayId) => {
      set({ isLoading: true, error: null });
      try {
        const response = await clearLiveImageOverlay({
          overlay_id: overlayId,
        });
        if (response.success) {
          set({
            activeOverlay: null,
            countdownSeconds: null,
            isLoading: false,
          });
        } else {
          set({
            error: response.message || 'Erro ao remover overlay',
            isLoading: false,
          });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao remover overlay',
          isLoading: false,
        });
        throw err;
      }
    },

    fetchRecentHandouts: async (campaignId) => {
      set({ isLoading: true, error: null });
      try {
        const response = await listRecentHandouts({
          campaign_id: campaignId,
          limit: 50,
        });
        set({
          recentHandouts: response.handouts,
          isLoading: false,
        });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar handouts recentes',
          isLoading: false,
        });
      }
    },

    replayHandout: async (handout) => {
      set({ isLoading: true, error: null });
      try {
        const config: LiveImageOverlayConfigDto = {
          ...DEFAULT_IMAGE_OVERLAY_CONFIG,
          title_caption: handout.title_caption,
        };
        const command: PushLiveImageOverlayCommand = {
          file_path: undefined,
          media_path: handout.media_path,
          overlay_id: handout.overlay_id,
          config,
        };
        const response = await pushLiveImageOverlay(command);
        if (response.success) {
          const overlay: ActiveImageOverlay = {
            overlay_id: response.overlay_id,
            media_path: response.media_path,
            config,
            sent_at: new Date().toISOString(),
          };
          set({
            activeOverlay: overlay,
            isLoading: false,
          });
        } else {
          set({
            error: response.message || 'Erro ao reexibir handout',
            isLoading: false,
          });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao reexibir handout',
          isLoading: false,
        });
        throw err;
      }
    },
  }))
);

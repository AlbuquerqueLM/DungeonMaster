/* ============================================================================
   DungeonMaster — Store de Envio de Mensagem (Passo 37/50)
   Zustand store para o estado de sussurros privados, anúncios de tela e
   clientes conectados durante a sessão ao vivo.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  ActiveScreenAnnouncement,
  BroadcastLiveScreenAnnouncementCommand,
  ConnectedClientDto,
  LiveBannerStyle,
  PrivateChatMessageDto,
  SendPrivateWhisperCommand,
} from './types';
import {
  broadcastLiveScreenAnnouncement,
  clearLiveScreenAnnouncement,
  getPrivateChatHistory,
  listConnectedClients,
  sendPrivateWhisperToClient,
} from './ipc';
import { BANNER_STYLES } from './types';

export interface SendMessageStore {
  // Estado de sussurros privados
  connectedClients: ConnectedClientDto[];
  selectedClientId: string | null;
  privateChatHistory: PrivateChatMessageDto[];
  unreadCounts: Record<string, number>; // client_id -> contador de não lidas
  isLoadingClients: boolean;
  isLoadingHistory: boolean;
  error: string | null;

  // Estado de anúncio de tela
  activeAnnouncement: ActiveScreenAnnouncement | null;

  // Ações - clientes
  setLoadingClients: (loading: boolean) => void;
  setLoadingHistory: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setSelectedClient: (clientId: string | null) => void;
  fetchConnectedClients: () => Promise<void>;
  selectClient: (client: ConnectedClientDto) => void;

  // Ações - sussurro privado
  sendPrivateWhisper: (input: SendPrivateWhisperCommand) => Promise<void>;
  receivePrivateMessage: (message: PrivateChatMessageDto) => void;
  markClientRead: (clientId: string) => void;
  getUnreadCount: (clientId: string) => number;

  // Ações - histórico privado
  fetchPrivateChatHistory: (clientId: string) => Promise<void>;
  appendPrivateMessage: (message: PrivateChatMessageDto) => void;

  // Ações - anúncio de tela
  broadcastLiveScreenAnnouncement: (input: {
    message_text: string;
    banner_style: LiveBannerStyle;
    duration_seconds?: number;
  }) => Promise<void>;
  clearLiveScreenAnnouncement: (announcementId?: string) => Promise<void>;
  setActiveAnnouncement: (announcement: ActiveScreenAnnouncement | null) => void;
}

const getBannerColor = (style: LiveBannerStyle): string => {
  const found = BANNER_STYLES.find((b) => b.value === style);
  return found?.color ?? BANNER_STYLES[0]!.color;
};

export const useSendMessageStore = create<SendMessageStore>()(
  immer((set, get) => ({
    connectedClients: [],
    selectedClientId: null,
    privateChatHistory: [],
    unreadCounts: {},
    isLoadingClients: false,
    isLoadingHistory: false,
    error: null,
    activeAnnouncement: null,

    setLoadingClients: (loading) => set({ isLoadingClients: loading }),
    setLoadingHistory: (loading) => set({ isLoadingHistory: loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),
    setSelectedClient: (clientId) => set({ selectedClientId: clientId }),

    selectClient: (client) => {
      set((state) => {
        state.selectedClientId = client.client_id;
        // Marca como lido ao selecionar
        if (state.unreadCounts[client.client_id]) {
          state.unreadCounts[client.client_id] = 0;
        }
      });
    },

    fetchConnectedClients: async () => {
      set({ isLoadingClients: true, error: null });
      try {
        const response = await listConnectedClients({});
        set({
          connectedClients: response.clients,
          isLoadingClients: false,
        });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar clientes conectados',
          isLoadingClients: false,
        });
      }
    },

    sendPrivateWhisper: async (input) => {
      set({ error: null });
      try {
        const response = await sendPrivateWhisperToClient(input);
        if (response.success) {
          // Adiciona a mensagem enviada ao histórico local imediatamente
          const sentMessage: PrivateChatMessageDto = {
            id: response.message_id,
            sender: input.sender_alias ?? 'Narrador',
            message: input.message_text,
            timestamp: new Date().toISOString(),
            is_from_narrator: true,
          };
          set((state) => {
            state.privateChatHistory = [...state.privateChatHistory, sentMessage];
            if (state.selectedClientId === input.target_client_id) {
              state.unreadCounts[input.target_client_id] = 0;
            } else {
              state.unreadCounts[input.target_client_id] =
                (state.unreadCounts[input.target_client_id] ?? 0) + 1;
            }
          });
        } else {
          set({ error: response.message || 'Erro ao enviar sussurro' });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao enviar sussurro',
        });
        throw err;
      }
    },

    receivePrivateMessage: (message) => {
      set((state) => {
        state.privateChatHistory = [...state.privateChatHistory, message];
        if (state.selectedClientId !== message.sender) {
          // Incrementa não lidas se não estiver na conversa com este remetente
          // Usamos o sender como chave (o remetente da mensagem recebida)
          const clientId = message.sender;
          state.unreadCounts[clientId] = (state.unreadCounts[clientId] ?? 0) + 1;
        }
      });
    },

    markClientRead: (clientId) => {
      set((state) => {
        if (state.unreadCounts[clientId]) {
          state.unreadCounts[clientId] = 0;
        }
      });
    },

    getUnreadCount: (clientId) => {
      return get().unreadCounts[clientId] ?? 0;
    },

    fetchPrivateChatHistory: async (clientId) => {
      set({ isLoadingHistory: true, error: null });
      try {
        const response = await getPrivateChatHistory({ client_id: clientId });
        set({
          privateChatHistory: response.messages,
          isLoadingHistory: false,
        });
        // Marca como lido ao carregar histórico
        set((state) => {
          state.unreadCounts[clientId] = 0;
        });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar histórico privado',
          isLoadingHistory: false,
        });
      }
    },

    appendPrivateMessage: (message) => {
      set((state) => {
        state.privateChatHistory = [...state.privateChatHistory, message];
      });
    },

    broadcastLiveScreenAnnouncement: async (input) => {
      set({ error: null });
      try {
        const broadcastInput: BroadcastLiveScreenAnnouncementCommand = {
          message_text: input.message_text,
          banner_style: input.banner_style,
        };
        if (input.duration_seconds !== undefined) {
          broadcastInput.duration_seconds = input.duration_seconds;
        }
        const response = await broadcastLiveScreenAnnouncement(broadcastInput);
        if (response.success) {
          const banner = BANNER_STYLES.find((b) => b.value === input.banner_style);
          const announcement: ActiveScreenAnnouncement = {
            announcement_id: response.announcement_id,
            message_text: input.message_text,
            banner_style: input.banner_style,
            color: banner?.color ?? getBannerColor(input.banner_style),
            sent_at: new Date().toISOString(),
          };
          set({ activeAnnouncement: announcement });
        } else {
          set({ error: response.message || 'Erro ao transmitir anúncio' });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao transmitir anúncio',
        });
        throw err;
      }
    },

    clearLiveScreenAnnouncement: async (announcementId) => {
      set({ error: null });
      try {
        await clearLiveScreenAnnouncement({ announcement_id: announcementId ?? undefined });
        set({ activeAnnouncement: null });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao remover anúncio',
        });
        throw err;
      }
    },

    setActiveAnnouncement: (announcement) => set({ activeAnnouncement: announcement }),
  }))
);

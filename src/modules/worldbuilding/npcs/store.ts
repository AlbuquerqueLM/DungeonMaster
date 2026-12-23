/* ============================================================================
   DungeonMaster — Store de NPCs (Passo 21/50)
   Zustand store para estado reativo da Wiki de NPCs: catálogo, NPC selecionado,
   dossiê hidratado e filtros.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  Npc,
  NpcDetails,
  NpcSummary,
  NpcTab,
  CreateNpcCommand,
  UpdateNpcCommand,
  ListNpcsFilters,
  GetNpcStatBlockTemplateResponseDto,
  SpawnNpcIntoActiveBattleResponseDto,
} from './types';
import {
  createNpc as createNpcIpc,
  deleteNpc as deleteNpcIpc,
  getNpc,
  getNpcDetails,
  getNpcStatBlockTemplate,
  listNpcs,
  spawnNpcIntoActiveBattle,
  updateNpc as updateNpcIpc,
} from './ipc';

export interface NpcStore {
  // Dados
  npcs: NpcSummary[];
  activeNpc: Npc | null;
  details: NpcDetails | null;
  isLoading: boolean;
  error: string | null;

  // Stat block
  statBlock: GetNpcStatBlockTemplateResponseDto | null;
  isStatBlockLoading: boolean;
  spawnResult: SpawnNpcIntoActiveBattleResponseDto | null;
  isSpawning: boolean;

  // Filtros
  filters: ListNpcsFilters;
  activeTab: NpcTab;

  // Ações de dados
  setNpcs: (npcs: NpcSummary[]) => void;
  setActiveNpc: (npc: Npc | null) => void;
  setDetails: (details: NpcDetails | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setFilters: (filters: Partial<ListNpcsFilters>) => void;
  setActiveTab: (tab: NpcTab) => void;

  fetchNpcs: (campaignId: string, filters?: ListNpcsFilters) => Promise<void>;
  selectNpc: (id: string) => Promise<void>;
  fetchDetails: (npcId: string) => Promise<void>;
  createNpc: (input: CreateNpcCommand) => Promise<Npc>;
  updateNpc: (input: UpdateNpcCommand) => Promise<Npc>;
  deleteNpc: (id: string) => Promise<void>;

  // Stat block actions
  fetchStatBlock: (npcId: string) => Promise<void>;
  spawnNpcInBattle: (campaignId: string, npcId: string, quantity?: number) => Promise<void>;

  clear: () => void;
}

export const useNpcStore = create<NpcStore>()(
  immer((set, get) => ({
    npcs: [],
    activeNpc: null,
    details: null,
    isLoading: false,
    error: null,
    statBlock: null,
    isStatBlockLoading: false,
    spawnResult: null,
    isSpawning: false,
    filters: {},
    activeTab: 'identidade',

    setNpcs: (npcs) => set({ npcs }),

    setActiveNpc: (npc) => set({ activeNpc: npc }),

    setDetails: (details) => set({ details }),

    setLoading: (loading) => set({ isLoading: loading }),

    setError: (error) => set({ error }),

    clearError: () => set({ error: null }),

    setFilters: (filters) =>
      set((state) => {
        state.filters = { ...state.filters, ...filters };
      }),

    setActiveTab: (tab) => set({ activeTab: tab }),

    fetchNpcs: async (campaignId, filters) => {
      set({ isLoading: true, error: null });
      try {
        const { npcs } = await listNpcs(campaignId, filters);
        set({ npcs, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar NPCs',
          isLoading: false,
        });
      }
    },

    selectNpc: async (id) => {
      set({ isLoading: true, error: null });
      try {
        const { npc } = await getNpc(id);
        set({ activeNpc: npc, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar NPC',
          isLoading: false,
        });
      }
    },

    fetchDetails: async (npcId) => {
      set({ isLoading: true, error: null });
      try {
        const { details } = await getNpcDetails(npcId);
        set({
          details,
          activeNpc: details.npc,
          isLoading: false,
        });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar detalhes do NPC',
          isLoading: false,
        });
      }
    },

    createNpc: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const { npc } = await createNpcIpc(input);
        set((state) => ({
          npcs: [...state.npcs, npc],
          activeNpc: npc,
          isLoading: false,
        }));
        if (npc.campaign_id) {
          get().fetchNpcs(npc.campaign_id);
        }
        return npc;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao criar NPC',
          isLoading: false,
        });
        throw err;
      }
    },

    updateNpc: async (input) => {
      set({ error: null });
      try {
        const { npc } = await updateNpcIpc(input);
        set((state) => ({
          activeNpc: state.activeNpc?.id === npc.id ? npc : state.activeNpc,
          npcs: state.npcs.map((n) => (n.id === npc.id ? npc : n)),
        }));
        if (npc.campaign_id) {
          get().fetchNpcs(npc.campaign_id);
        }
        return npc;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao atualizar NPC',
        });
        throw err;
      }
    },

    deleteNpc: async (id) => {
      set({ isLoading: true, error: null });
      try {
        await deleteNpcIpc({ id });
        set((state) => ({
          npcs: state.npcs.filter((n) => n.id !== id),
          activeNpc: state.activeNpc?.id === id ? null : state.activeNpc,
          details: state.details?.npc.id === id ? null : state.details,
          isLoading: false,
        }));
        const { activeNpc } = get();
        if (activeNpc?.campaign_id) {
          get().fetchNpcs(activeNpc.campaign_id);
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao excluir NPC',
          isLoading: false,
        });
        throw err;
      }
    },

    fetchStatBlock: async (npcId: string) => {
      set({ isStatBlockLoading: true, error: null });
      try {
        const response = await getNpcStatBlockTemplate({ npc_id: npcId });
        set({ statBlock: response, isStatBlockLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar stat block',
          isStatBlockLoading: false,
        });
      }
    },

    spawnNpcInBattle: async (campaignId: string, npcId: string, quantity: number = 1) => {
      set({ isSpawning: true, error: null });
      try {
        const response = await spawnNpcIntoActiveBattle({
          campaign_id: campaignId,
          npc_id: npcId,
          quantity,
        });
        set({ spawnResult: response, isSpawning: false });
        if (response.success && response.spawned_count > 0) {
          const { activeNpc } = get();
          if (activeNpc?.campaign_id) {
            get().fetchNpcs(activeNpc.campaign_id);
          }
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao spawnar NPC na batalha',
          isSpawning: false,
        });
        throw err;
      }
    },

    clear: () =>
      set({
        npcs: [],
        activeNpc: null,
        details: null,
        isLoading: false,
        statBlock: null,
        isStatBlockLoading: false,
        spawnResult: null,
        isSpawning: false,
        error: null,
        filters: {},
        activeTab: 'identidade',
      }),
  }))
);

/* --------------------------------------------------------------------------  
   Conversão do DTO do backend para o modelo do store.
   -------------------------------------------------------------------------- */

export function npcDtoToSummary(dto: NpcSummary): NpcSummary {
  return dto;
}

export function npcDetailsDtoToDetails(dto: NpcDetails): NpcDetails {
  return dto;
}

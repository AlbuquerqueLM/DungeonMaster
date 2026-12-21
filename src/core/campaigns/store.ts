/* ============================================================================
   DungeonMaster — Campaign Store (Passo 07/50)
   Zustand store para gerenciamento de campanhas ativas.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { persist } from 'zustand/middleware';
import type { CampaignSummary } from './types';

export interface CampaignStore {
  activeCampaignId: string | null;
  campaigns: CampaignSummary[];
  setActiveCampaign: (id: string | null) => void;
  setCampaigns: (campaigns: CampaignSummary[]) => void;
  addCampaign: (campaign: CampaignSummary) => void;
  updateCampaign: (id: string, updates: Partial<CampaignSummary>) => void;
  removeCampaign: (id: string) => void;
  getActiveCampaign: () => CampaignSummary | undefined;
}

export const useCampaignStore = create<CampaignStore>()(
  persist(
    immer((set, get) => ({
      activeCampaignId: null,
      campaigns: [],

      setActiveCampaign: (id) => set({ activeCampaignId: id }),

      setCampaigns: (campaigns) => set({ campaigns }),

      addCampaign: (campaign) =>
        set((state) => ({
          campaigns: [...state.campaigns, campaign],
        })),

      updateCampaign: (id, updates) =>
        set((state) => ({
          campaigns: state.campaigns.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        })),

      removeCampaign: (id) =>
        set((state) => ({
          campaigns: state.campaigns.filter((c) => c.id !== id),
          activeCampaignId: state.activeCampaignId === id ? null : state.activeCampaignId,
        })),

      getActiveCampaign: () => {
        const { activeCampaignId, campaigns } = get();
        return campaigns.find((c) => c.id === activeCampaignId);
      },
    })),
    { name: 'dm-campaign-storage' }
  )
);

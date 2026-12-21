import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { persist } from 'zustand/middleware';

export type Theme = 'dark' | 'light';

export interface Campaign {
  id: string;
  name: string;
  system_type: 'ADD_2E' | 'HUNTERS_HUNTED' | 'AVATAR_LEGENDS';
  narrator: string;
  is_active: boolean;
}

export interface AppState {
  theme: Theme;
  setTheme: (_theme: Theme) => void;
  activeCampaign: Campaign | null;
  setActiveCampaign: (campaign: Campaign | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    immer((set) => ({
      theme: 'dark',
      activeCampaign: null,
      setTheme: (theme) => set({ theme }),
      setActiveCampaign: (campaign) => set({ activeCampaign: campaign }),
    })),
    { name: 'dm-app-storage' }
  )
);

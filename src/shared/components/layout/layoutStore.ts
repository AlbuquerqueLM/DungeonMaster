/* ============================================================================
   DungeonMaster — Layout Store (Passo 05/50)
   Estado global do layout da aplicação: largura da sidebar, modo recolhido,
   grupos expandidos e abas fixas. Persistido via Zustand `persist`.
   ============================================================================ */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

export type SidebarMode = 'expanded' | 'compact' | 'drawer';

export interface LayoutState {
  // Sidebar
  sidebarWidth: number; // em px, entre 240 e 340
  sidebarMode: SidebarMode;
  expandedGroups: Set<string>; // IDs de grupos expandidos
  isDrawerOpen: boolean;

  // Workspace
  pinnedTabIds: Set<string>; // IDs de abas fixadas
  keepAliveTabIds: Set<string>; // IDs de abas com preservação de estado

  // Navegação / Deep-linking (Passo 09/50)
  commandPaletteOpen: boolean;
  focusTarget: FocusTarget | null;

  // Ações
  setSidebarWidth: (width: number) => void;
  setSidebarMode: (mode: SidebarMode) => void;
  toggleGroup: (groupId: string) => void;
  setGroupExpanded: (groupId: string, expanded: boolean) => void;
  toggleDrawer: () => void;
  setDrawerOpen: (open: boolean) => void;
  pinTab: (tabId: string) => void;
  unpinTab: (tabId: string) => void;
  toggleKeepAlive: (tabId: string) => void;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  setFocusTarget: (target: FocusTarget | null) => void;
  navigateToEntity: (target: FocusTarget) => void;
}

export interface FocusTarget {
  tabId: string;
  entityType:
    | 'campaign'
    | 'character'
    | 'npc'
    | 'location'
    | 'quest'
    | 'narration'
    | 'spreadsheet'
    | 'map'
    | null;
  entityId: string | null;
  openDrawer?: boolean;
}

const DEFAULT_SIDEBAR_WIDTH = 280;
const MIN_SIDEBAR_WIDTH = 240;
const MAX_SIDEBAR_WIDTH = 340;

export const useLayoutStore = create<LayoutState>()(
  persist(
    immer((set) => ({
      // Estado inicial
      sidebarWidth: DEFAULT_SIDEBAR_WIDTH,
      sidebarMode: 'expanded',
      expandedGroups: new Set(['campaign', 'combat']), // grupos expandidos por padrão
      isDrawerOpen: false,
      pinnedTabIds: new Set(),
      keepAliveTabIds: new Set(),
      commandPaletteOpen: false,
      focusTarget: null,

      // Ações
      setSidebarWidth: (width) =>
        set((state) => {
          state.sidebarWidth = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, width));
        }),

      setSidebarMode: (mode) =>
        set((state) => {
          state.sidebarMode = mode;
          if (mode === 'drawer') {
            state.isDrawerOpen = false;
          }
        }),

      toggleGroup: (groupId) =>
        set((state) => {
          if (state.expandedGroups.has(groupId)) {
            state.expandedGroups.delete(groupId);
          } else {
            state.expandedGroups.add(groupId);
          }
        }),

      setGroupExpanded: (groupId, expanded) =>
        set((state) => {
          if (expanded) {
            state.expandedGroups.add(groupId);
          } else {
            state.expandedGroups.delete(groupId);
          }
        }),

      toggleDrawer: () =>
        set((state) => {
          state.isDrawerOpen = !state.isDrawerOpen;
        }),

      setDrawerOpen: (open) =>
        set((state) => {
          state.isDrawerOpen = open;
        }),

      pinTab: (tabId) =>
        set((state) => {
          state.pinnedTabIds.add(tabId);
        }),

      unpinTab: (tabId) =>
        set((state) => {
          state.pinnedTabIds.delete(tabId);
        }),

      toggleKeepAlive: (tabId) =>
        set((state) => {
          if (state.keepAliveTabIds.has(tabId)) {
            state.keepAliveTabIds.delete(tabId);
          } else {
            state.keepAliveTabIds.add(tabId);
          }
        }),

      openCommandPalette: () =>
        set((state) => {
          state.commandPaletteOpen = true;
        }),

      closeCommandPalette: () =>
        set((state) => {
          state.commandPaletteOpen = false;
        }),

      setFocusTarget: (target) =>
        set((state) => {
          state.focusTarget = target;
        }),

      navigateToEntity: (target) =>
        set((state) => {
          state.focusTarget = target;
          state.commandPaletteOpen = false;
        }),
    })),
    {
      name: 'dm-layout-storage',
      partialize: (state) => ({
        sidebarWidth: state.sidebarWidth,
        sidebarMode: state.sidebarMode,
        expandedGroups: Array.from(state.expandedGroups),
        pinnedTabIds: Array.from(state.pinnedTabIds),
        keepAliveTabIds: Array.from(state.keepAliveTabIds),
      }),
      // Reconstroi os Sets ao hidratar
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<LayoutState> | null;
        return {
          ...currentState,
          ...(persisted ?? {}),
          expandedGroups: new Set(persisted?.expandedGroups ?? []),
          pinnedTabIds: new Set(persisted?.pinnedTabIds ?? []),
          keepAliveTabIds: new Set(persisted?.keepAliveTabIds ?? []),
          commandPaletteOpen: false,
          focusTarget: null,
        };
      },
    }
  )
);

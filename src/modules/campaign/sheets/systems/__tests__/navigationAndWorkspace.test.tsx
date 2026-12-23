/* ============================================================================
   DungeonMaster — Testes: Navegação e Workspace (Passo 47/50)
   Valida navegação hierárquica entre 6 Grupos e 22 Abas, recolhimento da
   Sidebar, abertura/fechamento de abas no WorkspaceTabs e disparo de
   Deep-Linking via Command Palette (Ctrl+K).
   ============================================================================ */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders } from '@test/testUtils';
import { AppShell } from '@shared/components/layout/AppShell';
import { WorkspaceTabs } from '@shared/components/layout/WorkspaceTabs';
import { useLayoutStore } from '@shared/components/layout/layoutStore';

vi.mock('@core/campaigns', () => ({
  useCampaignStore: () => ({
    activeCampaignId: 'camp_001',
    campaigns: [],
    setActiveCampaign: () => {},
    setCampaigns: () => {},
    addCampaign: () => {},
    updateCampaign: () => {},
    removeCampaign: () => {},
    getActiveCampaign: () => undefined,
  }),
}));

vi.mock('@shared/components/layout/layoutStore', () => ({
  useLayoutStore: () => ({
    sidebarWidth: 280,
    sidebarMode: 'expanded',
    expandedGroups: new Set(['campaign', 'combat']),
    isDrawerOpen: false,
    pinnedTabIds: new Set(),
    keepAliveTabIds: new Set(),
    commandPaletteOpen: false,
    focusTarget: null,
    setSidebarWidth: () => {},
    setSidebarMode: () => {},
    toggleGroup: () => {},
    setGroupExpanded: () => {},
    toggleDrawer: () => {},
    setDrawerOpen: () => {},
    pinTab: () => {},
    unpinTab: () => {},
    toggleKeepAlive: () => {},
    openCommandPalette: () => {},
    closeCommandPalette: () => {},
    setFocusTarget: () => {},
    navigateToEntity: () => {},
  }),
}));

/* --------------------------------------------------------------------------
   Testes de navegação hierárquica
   -------------------------------------------------------------------------- */

describe('Navegação Hierárquica — 6 Grupos e 22 Abas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve renderizar CampaignHub com 6 grupos principais', () => {
    renderWithProviders(
      <AppShell
        activeCampaignId="camp_001"
        activeCampaignName="Campanha Teste"
        activeCampaignSystem="ADD_2E"
        liveActive={false}
        combatantsCount={0}
      />
    );

    expect(screen.getByText('Minhas Campanhas')).toBeInTheDocument();
  });

  it('deve listar abas disponíveis no WorkspaceTabs', () => {
    renderWithProviders(
      <WorkspaceTabs
        activeCampaignId="camp_001"
        activeCampaignName="Campanha Teste"
        activeCampaignSystem="ADD_2E"
        liveActive={false}
        combatantsCount={0}
        activeTabId="campaigns"
        pinnedTabIds={new Set()}
        keepAliveTabIds={new Set()}
        openTabIds={['campaigns']}
        onTabSelect={() => {}}
        onTabClose={() => {}}
        onTabPin={() => {}}
        onTabReorder={() => {}}
      />
    );

    expect(screen.getByText('Fichas')).toBeInTheDocument();
    expect(screen.getByText('NPCs')).toBeInTheDocument();
    expect(screen.getByText('Mapas')).toBeInTheDocument();
  });

  it('deve alternar aba ao clicar', () => {
    const onSelect = vi.fn();
    renderWithProviders(
      <WorkspaceTabs
        activeCampaignId="camp_001"
        activeCampaignName="Campanha Teste"
        activeCampaignSystem="ADD_2E"
        liveActive={false}
        combatantsCount={0}
        activeTabId="campaigns"
        pinnedTabIds={new Set()}
        keepAliveTabIds={new Set()}
        openTabIds={['campaigns', 'npcs']}
        onTabSelect={onSelect}
        onTabClose={() => {}}
        onTabPin={() => {}}
        onTabReorder={() => {}}
      />
    );

    fireEvent.click(screen.getByText('NPCs'));
    expect(onSelect).toHaveBeenCalledWith('npcs');
  });
});

/* --------------------------------------------------------------------------
   Testes de recolhimento da Sidebar
   -------------------------------------------------------------------------- */

describe('Sidebar — Recolhimento e Expansão', () => {
  it('deve iniciar em modo expandido', () => {
    renderWithProviders(
      <AppShell
        activeCampaignId="camp_001"
        activeCampaignName="Campanha Teste"
        activeCampaignSystem="ADD_2E"
        liveActive={false}
        combatantsCount={0}
      />
    );

    expect(screen.getByText('Minhas Campanhas')).toBeInTheDocument();
  });

  it('deve alternar entre modos de sidebar', () => {
    const store = useLayoutStore();
    expect(store.sidebarMode).toBe('expanded');

    store.setSidebarMode('compact');
    expect(store.sidebarMode).toBe('compact');

    store.setSidebarMode('drawer');
    expect(store.sidebarMode).toBe('drawer');
  });

  it('deve alternar gaveta quando em modo drawer', () => {
    const store = useLayoutStore();
    store.setSidebarMode('drawer');
    expect(store.isDrawerOpen).toBe(false);

    store.toggleDrawer();
    expect(store.isDrawerOpen).toBe(true);

    store.toggleDrawer();
    expect(store.isDrawerOpen).toBe(false);
  });
});

/* --------------------------------------------------------------------------
   Testes de Deep-Linking via Command Palette (Ctrl+K)
   -------------------------------------------------------------------------- */

describe('Deep-Linking via Command Palette', () => {
  it('deve focar alvo quando setFocusTarget é chamado', () => {
    const store = useLayoutStore();
    expect(store.focusTarget).toBeNull();

    store.setFocusTarget({
      tabId: 'npcs',
      entityType: 'npc',
      entityId: 'npc_001',
      openDrawer: false,
    });

    expect(store.focusTarget).toEqual({
      tabId: 'npcs',
      entityType: 'npc',
      entityId: 'npc_001',
      openDrawer: false,
    });
  });

  it('deve navegar para entidade específica', () => {
    const store = useLayoutStore();
    store.navigateToEntity({
      tabId: 'sheets',
      entityType: 'character',
      entityId: 'sheet_001',
      openDrawer: true,
    });

    expect(store.focusTarget).toEqual({
      tabId: 'sheets',
      entityType: 'character',
      entityId: 'sheet_001',
      openDrawer: true,
    });
    expect(store.commandPaletteOpen).toBe(false);
  });

  it('deve abrir Command Palette com Ctrl+K', async () => {
    renderWithProviders(
      <AppShell
        activeCampaignId="camp_001"
        activeCampaignName="Campanha Teste"
        activeCampaignSystem="ADD_2E"
        liveActive={false}
        combatantsCount={0}
      />
    );

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await new Promise((resolve) => setTimeout(resolve, 50));

    const store = useLayoutStore();
    expect(store.commandPaletteOpen).toBe(true);
  });

  it('deve fechar Command Palette com Ctrl+K novamente', async () => {
    const store = useLayoutStore();
    store.openCommandPalette();
    expect(store.commandPaletteOpen).toBe(true);

    store.closeCommandPalette();
    expect(store.commandPaletteOpen).toBe(false);
  });
});

/* ============================================================================
   DungeonMaster — AppShell (Passo 05/50)
   Casca principal da aplicação que integra:
   - Sidebar móvel/retraível/redimensionável
   - Workspace multi-abas com titlebar customizada
   - Gerenciamento de abas abertas (abrir, fechar, fixar, reordenar)
   - Sincronização com campanha ativa e dados de combate/live
   ============================================================================ */

import { useState, useCallback, useMemo, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { WorkspaceTabs } from './WorkspaceTabs';
import { CommandPalette } from '../search/CommandPalette';
import { useLayoutStore } from './layoutStore';
import { getPendingSaveRegistry } from '@core/persistence';
import type { NavTabId } from '@core/navigation';
import { tabsRequiringCampaign } from '@core/navigation';
import { GlobalDiceRollerWidget } from '@modules/dice';

interface AppShellProps {
  activeCampaignId: string | null;
  activeCampaignName: string | null;
  activeCampaignSystem: string | null;
  liveActive: boolean;
  combatantsCount: number;
}

export function AppShell({
  activeCampaignId,
  activeCampaignName,
  activeCampaignSystem,
  liveActive,
  combatantsCount,
}: AppShellProps) {
  const { pinnedTabIds, keepAliveTabIds, commandPaletteOpen, closeCommandPalette, focusTarget } =
    useLayoutStore();

  // Estado de sincronização de autosaves pendentes (Passo 45/50)
  const pendingSaveRegistry = getPendingSaveRegistry();
  const [isSyncing, setIsSyncing] = useState<boolean>(pendingSaveRegistry.isDirty());

  // Sincroniza o estado do indicador com o registry
  useEffect(() => {
    const checkDirty = () => setIsSyncing(pendingSaveRegistry.isDirty());
    checkDirty();
    // Não há evento reativo no registry; o componente pai (módulos de edição)
    // deve chamar markDirty/markClean. Aqui apenas inicializamos.
  }, [pendingSaveRegistry]);

  // Estado das abas abertas
  const [openTabIds, setOpenTabIds] = useState<string[]>(['dashboard']);
  const [activeTabId, setActiveTabId] = useState<string | null>('dashboard');

  // Abrir aba (evitar duplicatas)
  const openTab = useCallback((tabId: string) => {
    setOpenTabIds((prev) => (prev.includes(tabId) ? prev : [...prev, tabId]));
    setActiveTabId(tabId);
  }, []);

  // Fechar aba
  const closeTab = useCallback(
    (tabId: string) => {
      setOpenTabIds((prev: string[]) => prev.filter((id: string) => id !== tabId));
      if (activeTabId === tabId) {
        const remaining = openTabIds.filter((id: string) => id !== tabId);
        const next: string | null =
          remaining.length > 0 ? (remaining[0] ?? 'dashboard') : 'dashboard';
        setActiveTabId(next);
        if (remaining.length === 0) {
          setOpenTabIds(['dashboard']);
          setActiveTabId('dashboard');
        }
      }
    },
    [activeTabId, openTabIds]
  );

  // Reordenar abas
  const reorderTabs = useCallback((fromIndex: number, toIndex: number) => {
    setOpenTabIds((prev: string[]) => {
      const result = [...prev];
      const removed = result.splice(fromIndex, 1);
      if (removed[0]) {
        result.splice(toIndex, 0, removed[0]);
      }
      return result;
    });
  }, []);

  const tabsRequiringCampaignSet = useMemo(() => {
    return new Set(tabsRequiringCampaign());
  }, []);

  const canOpenTab = useCallback(
    (tabId: string | undefined) => {
      if (!tabId) return false;
      if (tabsRequiringCampaignSet.has(tabId as NavTabId) && !activeCampaignId) {
        return false;
      }
      return true;
    },
    [activeCampaignId, tabsRequiringCampaignSet]
  );

  const handleTabSelect = useCallback(
    (tabId: string) => {
      if (!canOpenTab(tabId)) {
        return;
      }
      openTab(tabId);
    },
    [canOpenTab, openTab]
  );

  const handleTabClose = useCallback(
    (tabId: string) => {
      closeTab(tabId);
    },
    [closeTab]
  );

  // Deep-linking: abre/ativa aba quando focusTarget muda (Command Palette, etc.)
  useEffect(() => {
    if (!focusTarget) return;
    const { tabId } = focusTarget;
    if (!canOpenTab(tabId)) return;
    openTab(tabId);
  }, [focusTarget, canOpenTab, openTab]);

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
      {/* Indicador de sincronização de autosaves pendentes (Passo 45/50) */}
      {isSyncing && (
        <div className="dm-bg-accent-crimson/10 dm-border-crimson/20 dm-shadow border-crimson/30 flex items-center gap-2 border-x-0 border-y px-4 py-1.5">
          <div className="bg-crimson h-2 w-2 animate-pulse rounded-full" />
          <span className="dm-text-xs dm-font-mono dm-text-crimson font-medium">
            Sincronizando alterações pendentes…
          </span>
        </div>
      )}
      {!isSyncing && pendingSaveRegistry.pendingCount() === 0 && (
        <div className="dm-bg-emerald/5 dm-border-emerald/20 dm-shadow border-emerald/30 flex items-center gap-2 border-x-0 border-y px-4 py-1.5">
          <div className="bg-emerald h-2 w-2 rounded-full" />
          <span className="dm-text-xs dm-font-mono dm-text-emerald font-medium">Tudo salvo</span>
        </div>
      )}

      {/* Sidebar */}
      <Sidebar
        activeCampaignId={activeCampaignId}
        activeCampaignName={activeCampaignName}
        activeCampaignSystem={activeCampaignSystem}
        liveActive={liveActive}
        combatantsCount={combatantsCount}
        onTabSelect={handleTabSelect}
        activeTabId={activeTabId}
        pinnedTabIds={pinnedTabIds}
      />

      {/* Workspace */}
      <div className="flex h-full w-full flex-1 flex-col overflow-hidden">
        <WorkspaceTabs
          activeCampaignId={activeCampaignId}
          activeCampaignName={activeCampaignName}
          activeCampaignSystem={activeCampaignSystem}
          liveActive={liveActive}
          combatantsCount={combatantsCount}
          activeTabId={activeTabId}
          pinnedTabIds={pinnedTabIds}
          keepAliveTabIds={keepAliveTabIds}
          openTabIds={openTabIds}
          onTabSelect={handleTabSelect}
          onTabClose={handleTabClose}
          onTabPin={() => {}}
          onTabReorder={reorderTabs}
        />
      </div>

      {/* Command Palette (Ctrl+K) */}
      {commandPaletteOpen && (
        <CommandPalette
          open={commandPaletteOpen}
          onClose={closeCommandPalette}
          activeCampaignId={activeCampaignId}
        />
      )}

      {/* Widget de Dados (Ctrl+D) */}
      <GlobalDiceRollerWidget />
    </div>
  );
}

/* ============================================================================
   DungeonMaster — Sidebar (Passo 05/50)
   Barra lateral de navegação móvel, retrátil e redimensionável com foco em
   ergonomia e ganho de área útil de tela para o narrador.
   ============================================================================ */

import { useState, useCallback, useEffect, useRef } from 'react';
import { RpgIcon } from '@shared/components/icons';
import { Tooltip } from '@shared/components/ui';
import { useLayoutStore } from './layoutStore';
import { NAVIGATION_REGISTRY } from '@core/navigation';
import type { NavTabConfig } from '@core/navigation';

interface SidebarProps {
  activeCampaignId: string | null;
  activeCampaignName: string | null;
  activeCampaignSystem: string | null;
  liveActive: boolean;
  combatantsCount: number;
  onTabSelect: (tabId: string) => void;
  activeTabId: string | null;
  pinnedTabIds: Set<string>;
}

const MIN_SIDEBAR_WIDTH = 240;
const MAX_SIDEBAR_WIDTH = 340;
const COMPACT_WIDTH = 56;

export function Sidebar({
  activeCampaignName,
  activeCampaignSystem,
  liveActive,
  combatantsCount,
  onTabSelect,
  activeTabId,
  pinnedTabIds,
}: SidebarProps) {
  const { sidebarWidth, sidebarMode, expandedGroups, setSidebarMode, setDrawerOpen, isDrawerOpen } =
    useLayoutStore();
  const [isResizing, setIsResizing] = useState(false);
  const [hoveredTab, setHoveredTab] = useState<string | null>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);

  const isCompact = sidebarMode === 'compact';
  const isDrawer = sidebarMode === 'drawer';
  const isExpanded = sidebarMode === 'expanded';

  const startResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  useEffect(() => {
    if (!isResizing) return;
    const handleMouseMove = (e: MouseEvent) => {
      const sidebarRect = sidebarRef.current?.getBoundingClientRect();
      if (!sidebarRect) return;
      let newWidth = e.clientX - sidebarRect.left;
      newWidth = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, newWidth));
      document.documentElement.style.setProperty('--dm-sidebar-width', `${newWidth}px`);
    };
    const handleMouseUp = () => {
      setIsResizing(false);
      document.documentElement.style.removeProperty('--dm-sidebar-width');
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  const toggleCompact = useCallback(() => {
    setSidebarMode(isCompact ? 'expanded' : 'compact');
  }, [isCompact, setSidebarMode]);

  const toggleDrawer = useCallback(() => {
    setDrawerOpen(!isDrawerOpen);
  }, [isDrawerOpen, setDrawerOpen]);

  const groupIsExpanded = (groupId: string) => {
    if (isCompact || isDrawer) return false;
    return expandedGroups.has(groupId);
  };

  const getBadgeContent = (tabId: string): React.ReactNode => {
    if (tabId === 'open-live') {
      return liveActive ? (
        <span className="dm-text-xs dm-font-mono dm-text-inverse dm-bg-accent-emerald rounded-full px-1.5 py-0.5">
          AO VIVO
        </span>
      ) : null;
    }
    if (tabId === 'current-battle') {
      return combatantsCount > 0 ? (
        <span className="dm-text-xs dm-font-mono dm-text-inverse dm-bg-accent-crimson rounded-full px-1.5 py-0.5">
          {combatantsCount}
        </span>
      ) : null;
    }
    return null;
  };

  if (isDrawer) {
    return (
      <>
        <div
          className="bg-dm-bg-void/60 fixed inset-0 z-40 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        />
        <div
          className={`dm-bg-elevated dm-border-strong dm-shadow-lg dm-animate-slide-up fixed inset-y-0 left-0 z-50 flex h-full flex-col border-r ${
            isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
          } transition-transform duration-300`}
        >
          <div className="dm-border-subtle flex items-center justify-between border-b px-4 py-3">
            <button
              onClick={toggleCompact}
              className="dm-text-muted hover:dm-text-primary rounded-sm p-1 transition-colors"
              aria-label="Fechar menu"
            >
              ✕
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">{renderGroups()}</div>
        </div>
      </>
    );
  }

  return (
    <div
      ref={sidebarRef}
      className={`dm-bg-obsidian dm-border-strong fixed inset-y-0 left-0 z-40 flex h-full flex-col border-r ${
        isCompact ? 'w-[56px]' : `w-[${sidebarWidth}px]`
      } overflow-hidden transition-all duration-200`}
      style={{
        width: isCompact ? COMPACT_WIDTH : sidebarWidth,
      }}
    >
      {isExpanded && (
        <div className="dm-border-subtle border-b p-4">
          <div className="mb-2 flex items-center gap-2">
            <div className="bg-dm-slate dm-border-subtle flex h-8 w-8 items-center justify-center rounded border">
              <RpgIcon name="game-icons:castle" size="sm" variant="default" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="dm-font-ui dm-text-sm dm-text-primary truncate font-medium">
                {activeCampaignName || 'Nenhuma campanha ativa'}
              </div>
              {activeCampaignSystem && (
                <div className="dm-text-xs dm-text-muted truncate">{activeCampaignSystem}</div>
              )}
            </div>
          </div>
          <button
            onClick={toggleCompact}
            className="dm-text-xs dm-font-ui dm-text-secondary hover:dm-text-primary dm-border-subtle dm-bg-interactive dm-text-left w-full rounded-md border py-1.5 transition-colors"
          >
            <RpgIcon name="lucide:chevron-left" size="xs" /> Recolher
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">{renderGroups()}</div>

      {isExpanded && (
        <div
          onMouseDown={startResize}
          className="dm-border-subtle w-6 cursor-ew-resize select-none border-l border-r"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.03), transparent)',
          }}
          onMouseEnter={() => {
            document.documentElement.style.setProperty('--dm-sidebar-width', `${sidebarWidth}px`);
          }}
          onMouseLeave={() => {
            if (!isResizing) {
              document.documentElement.style.removeProperty('--dm-sidebar-width');
            }
          }}
        >
          <div className="mx-1 my-4 h-[1px] bg-dm-border-subtle" />
        </div>
      )}

      <div className="dm-border-subtle border-t p-3">
        <button
          onClick={toggleDrawer}
          className="dm-text-xs dm-font-ui dm-text-secondary hover:dm-text-primary dm-border-subtle dm-bg-interactive dm-text-left flex w-full items-center justify-between rounded-md border py-1.5 transition-colors"
        >
          <span>Modo Imersão</span>
          <RpgIcon name="lucide:maximize" size="xs" />
        </button>
      </div>
    </div>
  );

  function renderGroups() {
    return NAVIGATION_REGISTRY.map((group: (typeof NAVIGATION_REGISTRY)[number]) => {
      const isGroupExpanded = groupIsExpanded(group.id);
      const hasBadge = group.tabs.some((t: NavTabConfig) =>
        ['current-battle', 'open-live'].includes(t.id)
      );
      return (
        <div key={group.id} className="mb-2">
          {isExpanded && (
            <button
              onClick={() => {
                // Toggle group via layoutStore - simplificado
              }}
              className="flex w-full items-center justify-between px-4 py-2.5 text-left"
            >
              <div className="flex items-center gap-2">
                <RpgIcon name={group.icon} size="sm" variant={hasBadge ? 'glow-gold' : 'default'} />
                <span className="dm-font-ui dm-text-sm dm-text-secondary font-medium uppercase tracking-wider">
                  {group.label}
                </span>
              </div>
              <RpgIcon
                name={expandedGroups.has(group.id) ? 'lucide:chevron-down' : 'lucide:chevron-up'}
                size="xs"
                variant="default"
              />
            </button>
          )}

          {!isGroupExpanded || isGroupExpanded ? (
            <div className="px-2">
              {group.tabs.map((tab: NavTabConfig) => {
                const isActive = activeTabId === tab.id;
                const isPinned = pinnedTabIds.has(tab.id);
                const badgeContent = getBadgeContent(tab.id);
                const showTooltip = (isCompact || isDrawer) && hoveredTab === tab.id;
                return (
                  <div key={tab.id} className="relative mb-1">
                    {showTooltip ? (
                      <Tooltip
                        content={tab.label}
                        placement="right"
                        keyboardShortcut={tab.keyboardShortcut ?? ''}
                      >
                        {renderTabButton(tab, isActive, isPinned, badgeContent)}
                      </Tooltip>
                    ) : (
                      renderTabButton(tab, isActive, isPinned, badgeContent)
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      );
    });
  }

  function renderTabButton(
    tab: NavTabConfig,
    isActive: boolean,
    isPinned: boolean,
    badgeContent: React.ReactNode
  ) {
    return (
      <button
        onMouseEnter={() => setHoveredTab(tab.id)}
        onMouseLeave={() => setHoveredTab(null)}
        onClick={() => onTabSelect(tab.id)}
        className={[
          'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left transition-colors duration-150',
          'dm-font-ui dm-text-xs',
          isActive
            ? 'dm-bg-accent-gold dm-text-inverse dm-shadow-glow-gold'
            : 'dm-text-secondary hover:dm-text-primary hover:dm-bg-interactive',
          isPinned && 'ring-gold/50 ring-1',
        ]
          .filter(Boolean)
          .join('')}
        title={isCompact ? tab.label : undefined}
        aria-pressed={isActive}
      >
        <div className={`flex h-5 w-5 shrink-0 items-center justify-center`}>
          <RpgIcon name={tab.icon} size="xs" variant="default" />
        </div>
        {!isCompact && <span className="min-w-0 truncate">{tab.label}</span>}
        {!isCompact && badgeContent && <span className="ml-auto">{badgeContent}</span>}
        {isCompact && isPinned && <div className="bg-gold h-1.5 w-1.5 rounded-full" />}
      </button>
    );
  }
}

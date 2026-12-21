export { AppShell } from './AppShell';
export { Sidebar } from './Sidebar';
export { WorkspaceTabs } from './WorkspaceTabs';
export { ModuleErrorBoundary, withModuleErrorBoundary } from './ModuleErrorBoundary';
export { useLayoutStore, type SidebarMode } from './layoutStore';
export type { NavGroupId, NavTabId, NavTabConfig, NavGroupConfig } from '@core/navigation';
export {
  NAVIGATION_REGISTRY,
  findTabById,
  findGroupById,
  tabsRequiringCampaign,
  tabsWithBadge,
  tabByKeyboardShortcut,
  TOTAL_TABS,
} from '@core/navigation';

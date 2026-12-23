/* ============================================================================
   DungeonMaster — Test Utils IPC Mock & Component Harness (Passo 47/50)
   Fornece mock tipado do invoke do Tauri e helper de renderização para
   testes de integração React sem dependência do binário Tauri.
   ============================================================================ */

import { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, RenderResult } from '@testing-library/react';
import { useToastStore } from '@core/notifications';
import { usePackManagerStore } from '@modules/pack_manager';
import { useSettingsStore } from '@modules/settings';

type InvokeArgs = Record<string, unknown>;
type InvokeHandler = (command: string, args: InvokeArgs) => Promise<unknown>;

const invokeHandlers: Map<string, InvokeHandler> = new Map();

export function registerIpcHandler(command: string, handler: InvokeHandler): void {
  invokeHandlers.set(command, handler);
}

export function unregisterIpcHandler(command: string): void {
  invokeHandlers.delete(command);
}

export function clearAllIpcHandlers(): void {
  invokeHandlers.clear();
}

export async function mockInvoke<T>(command: string, args?: InvokeArgs): Promise<T> {
  const handler = invokeHandlers.get(command);
  if (handler) {
    return (handler as InvokeHandler)(command, args ?? {}) as Promise<T>;
  }

  const defaultHandlers: Record<string, unknown> = {
    system_health_check: {
      ok: true,
      data: {
        app_version: '0.1.0-test',
        os_arch: 'x64',
        os_family: 'linux',
        available_memory_mb: 8192,
        tokio_runtime: true,
        app_data_path: '/tmp/test/app_data',
        db_path: '/tmp/test/app_data/db/dungeonmaster.sqlite',
        sqlite_wal_mode: 'wal',
        last_migration_version: '0010',
        db_size_bytes: 1024,
      },
    },
    get_active_battle_state: null,
    list_campaigns: { campaigns: [] },
    list_npcs: { npcs: [] },
    list_maps: { maps: [] },
    list_character_sheets: { sheets: [] },
    list_quests: { quests: [] },
    list_locations_tree: { locations: [] },
    list_combat_assets: { assets: [] },
    get_live_session_status: { status: 'OFFLINE' },
    get_app_diagnostics: {
      build_version: '0.1.0-test',
      install_path: '/tmp/test/install',
      data_path: '/tmp/test/data',
      db_path: '/tmp/test/data/db/dungeonmaster.sqlite',
      sqlite_wal_mode: 'WAL',
      last_migration_version: '0010',
      db_size_bytes: 1024,
      available_backups: 0,
      recent_logs: [],
    },
  };

  const defaultResponse = defaultHandlers[command];
  if (defaultResponse !== undefined) {
    return defaultResponse as T;
  }

  throw new Error(`IPC[${command}]: nenhum handler mock registrado`);
}

export function installIpcMock(): void {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { invoke } = require('@tauri-apps/api/core');
  (invoke as unknown as InvokeHandler) = ((command: string, args?: InvokeArgs) => {
    return mockInvoke(command, args) as Promise<unknown>;
  }) as InvokeHandler;
}

export function restoreIpcInvoke(): void {
  clearAllIpcHandlers();
}

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        refetchOnMount: false,
      },
    },
  });
}

export function renderWithProviders(ui: ReactNode): RenderResult {
  const queryClient = createTestQueryClient();

  useToastStore.setState({ toasts: [] });
  usePackManagerStore.setState({
    operation: {
      kind: null,
      running: false,
      progress: 0,
      stage: '',
      message: '',
      error: null,
      result: null,
    },
    lastExportResult: null,
    lastImportResult: null,
  });
  useSettingsStore.setState({});

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const renderResult = render(ui, { wrapper });
  return {
    ...renderResult,
    queryClient,
  } as RenderResult & { queryClient: QueryClient };
}

export function renderWithIpcMock(ui: ReactNode): RenderResult {
  installIpcMock();
  return renderWithProviders(ui);
}

export function waitForMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createClickEvent(): MouseEvent {
  return new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    view: window,
  });
}

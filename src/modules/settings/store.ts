/* ============================================================================
   DungeonMaster — Store de Configurações (Passo 39/50)
   Zustand store para estado de configurações globais, backups, atalhos e
   diagnóstico da aplicação DungeonMaster.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  AppDiagnosticsDto,
  AppSettingsDto,
  BackupInfoDto,
  OrphanMediaScanResult,
  SettingsTab,
} from './types';
import { applySettings, getSettings, scanAndCleanOrphanMedia } from './ipc';
import { DEFAULT_APP_SETTINGS } from './types';

export interface SettingsStore {
  // Estado de configurações
  settings: AppSettingsDto;
  isLoadingSettings: boolean;
  error: string | null;

  // Estado de backups
  backups: BackupInfoDto[];
  isLoadingBackups: boolean;

  // Estado de diagnóstico
  diagnostics: AppDiagnosticsDto | null;
  isLoadingDiagnostics: boolean;

  // Estado de varredura de mídia órfã
  isScanningOrphanMedia: boolean;
  orphanScanResult: OrphanMediaScanResult | null;

  // Navegação de abas
  activeTab: SettingsTab;

  // Ações - configurações
  setSettings: (settings: AppSettingsDto) => void;
  setLoadingSettings: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  fetchSettings: () => Promise<void>;
  saveSettings: (updates: Partial<AppSettingsDto>) => Promise<void>;

  // Ações - backups
  fetchBackups: () => Promise<void>;
  createBackup: () => Promise<void>;
  restoreBackup: (filename: string) => Promise<void>;
  deleteBackup: (filename: string) => Promise<void>;

  // Ações - diagnóstico
  fetchDiagnostics: () => Promise<void>;

  // Ações - mídia órfã
  scanOrphanMedia: (dryRun: boolean) => Promise<void>;
  clearOrphanScanResult: () => void;

  // Ações - abas
  setActiveTab: (tab: SettingsTab) => void;

  // Ações - hotkeys
  updateHotkey: (action: string, keyCombo: string) => void;
  resetHotkeys: () => void;
}

export const useSettingsStore = create<SettingsStore>()(
  immer((set, get) => ({
    settings: DEFAULT_APP_SETTINGS,
    isLoadingSettings: false,
    error: null,
    backups: [],
    isLoadingBackups: false,
    diagnostics: null,
    isLoadingDiagnostics: false,
    isScanningOrphanMedia: false,
    orphanScanResult: null,
    activeTab: 'APPEARANCE',

    setSettings: (settings) => set({ settings }),
    setLoadingSettings: (loading) => set({ isLoadingSettings: loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),

    fetchSettings: async () => {
      set({ isLoadingSettings: true, error: null });
      try {
        const response = await getSettings({});
        set({ settings: response.settings, isLoadingSettings: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar configurações',
          isLoadingSettings: false,
        });
      }
    },

    saveSettings: async (updates) => {
      set({ isLoadingSettings: true, error: null });
      try {
        const current = get().settings;
        const newSettings: AppSettingsDto = { ...current, ...updates };
        const response = await applySettings({ settings: newSettings });
        if (response.success) {
          set({ settings: newSettings, isLoadingSettings: false });
        } else {
          set({
            error: response.message || 'Erro ao salvar configurações',
            isLoadingSettings: false,
          });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao salvar configurações',
          isLoadingSettings: false,
        });
        throw err;
      }
    },

    fetchBackups: async () => {
      set({ isLoadingBackups: true, error: null });
      try {
        set({ backups: [], isLoadingBackups: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar backups',
          isLoadingBackups: false,
        });
      }
    },

    createBackup: async () => {
      set({ isLoadingBackups: true, error: null });
      try {
        set({ isLoadingBackups: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao criar backup',
          isLoadingBackups: false,
        });
        throw err;
      }
    },

    restoreBackup: async () => {
      set({ isLoadingBackups: true, error: null });
      try {
        set({ isLoadingBackups: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao restaurar backup',
          isLoadingBackups: false,
        });
        throw err;
      }
    },

    deleteBackup: async () => {
      set({ isLoadingBackups: true, error: null });
      try {
        set({ isLoadingBackups: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao excluir backup',
          isLoadingBackups: false,
        });
        throw err;
      }
    },

    fetchDiagnostics: async () => {
      set({ isLoadingDiagnostics: true, error: null });
      try {
        set({
          diagnostics: {
            build_version: '2.0.0-dev',
            install_path: 'C:\\Program Files\\DungeonMaster',
            data_path: '%LOCALAPPDATA%\\DungeonMaster\\Data',
            db_path: '%LOCALAPPDATA%\\DungeonMaster\\Data\\db\\dungeonmaster.sqlite',
            sqlite_wal_mode: 'WAL',
            last_migration_version: '0010',
            db_size_bytes: 0,
            available_backups: 0,
            recent_logs: [],
            error_message: null,
          },
          isLoadingDiagnostics: false,
        });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar diagnóstico',
          isLoadingDiagnostics: false,
        });
      }
    },

    scanOrphanMedia: async (dryRun) => {
      set({ isScanningOrphanMedia: true, error: null, orphanScanResult: null });
      try {
        const response = await scanAndCleanOrphanMedia({ dry_run: dryRun });
        if (response.success && response.result) {
          set({
            orphanScanResult: response.result,
            isScanningOrphanMedia: false,
          });
        } else {
          set({
            error: response.message || 'Erro ao escanear mídia órfã',
            isScanningOrphanMedia: false,
          });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao escanear mídia órfã',
          isScanningOrphanMedia: false,
        });
        throw err;
      }
    },

    clearOrphanScanResult: () => set({ orphanScanResult: null }),

    setActiveTab: (tab) => set({ activeTab: tab }),

    updateHotkey: (action, keyCombo) => {
      set((state) => {
        state.settings.custom_hotkeys = { ...state.settings.custom_hotkeys, [action]: keyCombo };
      });
    },

    resetHotkeys: () => {
      set((state) => {
        state.settings.custom_hotkeys = { ...DEFAULT_APP_SETTINGS.custom_hotkeys };
      });
    },
  }))
);

/* ============================================================================
   DungeonMaster — Tipos de Configurações (Passo 39/50)
   Contratos TypeScript espelhando o backend Rust para configurações globais
   da aplicação, garbage collector de mídia órfã e gerenciamento de backups.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Qualidade de renderização de gráficos.
   -------------------------------------------------------------------------- */

export type GraphicsQualityDto = 'LOW' | 'MEDIUM' | 'HIGH';

export const GRAPHICS_QUALITY_OPTIONS: { value: GraphicsQualityDto; label: string }[] = [
  { value: 'LOW', label: 'Baixa' },
  { value: 'MEDIUM', label: 'Média' },
  { value: 'HIGH', label: 'Alta' },
];

/* --------------------------------------------------------------------------
   Taxa de quadros alvo para renderização WebGL/PixiJS.
   -------------------------------------------------------------------------- */

export type TargetFpsDto = 30 | 60 | 120;

export const TARGET_FPS_OPTIONS: { value: TargetFpsDto; label: string }[] = [
  { value: 30, label: '30 FPS' },
  { value: 60, label: '60 FPS' },
  { value: 120, label: '120 FPS' },
];

/* --------------------------------------------------------------------------
   Escala da interface do usuário.
   -------------------------------------------------------------------------- */

export type UiScaleDto = 'P90' | 'P100' | 'P110' | 'P120';

export const UI_SCALE_OPTIONS: { value: UiScaleDto; label: string }[] = [
  { value: 'P90', label: '90%' },
  { value: 'P100', label: '100%' },
  { value: 'P110', label: '110%' },
  { value: 'P120', label: '120%' },
];

/* --------------------------------------------------------------------------
   Configurações globais da aplicação (espelha o backend Rust).
   -------------------------------------------------------------------------- */

export interface AppSettingsDto {
  live_default_port: number;
  live_default_max_movement: number;
  live_auto_tunnel: boolean;
  graphics_target_fps: TargetFpsDto;
  graphics_fog_quality: GraphicsQualityDto;
  graphics_enable_combat_animations: boolean;
  autosave_debounce_ms: number;
  custom_hotkeys: Record<string, string>;
  ui_scale: UiScaleDto;
}

export const DEFAULT_APP_SETTINGS: AppSettingsDto = {
  live_default_port: 8765,
  live_default_max_movement: 9.0,
  live_auto_tunnel: false,
  graphics_target_fps: 60,
  graphics_fog_quality: 'HIGH',
  graphics_enable_combat_animations: true,
  autosave_debounce_ms: 1000,
  custom_hotkeys: {
    undo: 'Ctrl+Z',
    redo: 'Ctrl+Y',
    next_turn: 'Space',
    measure: 'R',
    damage: 'D',
    heal: 'H',
    toggle_fullscreen: 'F11',
    toggle_sidebar: 'Ctrl+\\',
    command_palette: 'Ctrl+K',
  },
  ui_scale: 'P100',
};

/* --------------------------------------------------------------------------
   Resultado da varredura de mídia órfã.
   -------------------------------------------------------------------------- */

export interface OrphanMediaScanResult {
  orphan_count: number;
  bytes_recoverable: number;
  orphan_paths: string[];
}

/* --------------------------------------------------------------------------
   Comando de entrada via IPC.
   -------------------------------------------------------------------------- */

export interface ApplySettingsCommandDto {
  settings: AppSettingsDto;
}

export interface ApplySettingsResponseDto {
  success: boolean;
  message: string;
}

export interface GetSettingsCommandDto {
  _placeholder?: never;
}

export interface GetSettingsResponseDto {
  settings: AppSettingsDto;
}

export interface OpenDataFolderCommandDto {
  _placeholder?: never;
}

export interface OpenDataFolderResponseDto {
  success: boolean;
  path: string;
  message: string;
}

export interface ScanOrphanMediaCommandDto {
  dry_run: boolean;
}

export interface ScanOrphanMediaResponseDto {
  success: boolean;
  result: OrphanMediaScanResult | null;
  message: string;
}

/* --------------------------------------------------------------------------
   Informações de diagnóstico (reutiliza do módulo live se disponível).
   -------------------------------------------------------------------------- */

export interface AppDiagnosticsDto {
  build_version: string;
  install_path: string;
  data_path: string;
  db_path: string;
  sqlite_wal_mode: string;
  last_migration_version: string;
  db_size_bytes: number;
  available_backups: number;
  recent_logs: string[];
  error_message: string | null;
}

/* --------------------------------------------------------------------------
   Informações de backup.
   -------------------------------------------------------------------------- */

export interface BackupInfoDto {
  filename: string;
  size_bytes: number;
  created_at: string;
  sha256: string;
}

/* --------------------------------------------------------------------------
   Abas internas da página de configurações.
   -------------------------------------------------------------------------- */

export type SettingsTab =
  'APPEARANCE' | 'GRAPHICS' | 'LIVE' | 'BACKUPS' | 'HOTKEYS' | 'DIAGNOSTICS';

export const SETTINGS_TABS: { value: SettingsTab; label: string; icon: string }[] = [
  { value: 'APPEARANCE', label: 'Aparência & Ergonomia', icon: 'game-icons:palette' },
  { value: 'GRAPHICS', label: 'Gráficos & Performance', icon: 'game-icons:film-strip' },
  { value: 'LIVE', label: 'Modo Live & Rede', icon: 'game-icons:globe' },
  { value: 'BACKUPS', label: 'Backups & Armazenamento', icon: 'game-icons:safe' },
  { value: 'HOTKEYS', label: 'Atalhos de Teclado', icon: 'game-icons:keyboard' },
  { value: 'DIAGNOSTICS', label: 'Diagnóstico & Sobre', icon: 'game-icons:information' },
];

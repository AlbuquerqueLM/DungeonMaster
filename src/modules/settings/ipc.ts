/* ============================================================================
   DungeonMaster — IPC Client de Configurações (Passo 39/50)
   Wrapper tipado para comandos IPC de configurações globais via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  ApplySettingsCommandDto,
  ApplySettingsResponseDto,
  GetSettingsCommandDto,
  GetSettingsResponseDto,
  OpenDataFolderCommandDto,
  OpenDataFolderResponseDto,
  ScanOrphanMediaCommandDto,
  ScanOrphanMediaResponseDto,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------
   Aplica configurações globais da aplicação.
   -------------------------------------------------------------------------- */

export async function applySettings(
  input: ApplySettingsCommandDto
): Promise<ApplySettingsResponseDto> {
  return invoke<ApplySettingsResponseDto>('apply_settings', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------
   Obtém configurações atuais da aplicação.
   -------------------------------------------------------------------------- */

export async function getSettings(input: GetSettingsCommandDto): Promise<GetSettingsResponseDto> {
  return invoke<GetSettingsResponseDto>('get_settings', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------
   Abre a pasta de dados do aplicativo no explorador de arquivos.
   -------------------------------------------------------------------------- */

export async function openDataFolder(
  input: OpenDataFolderCommandDto
): Promise<OpenDataFolderResponseDto> {
  return invoke<OpenDataFolderResponseDto>(
    'open_data_folder_settings',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Escaneia e/ou remove arquivos de mídia órfãos.
   -------------------------------------------------------------------------- */

export async function scanAndCleanOrphanMedia(
  input: ScanOrphanMediaCommandDto
): Promise<ScanOrphanMediaResponseDto> {
  return invoke<ScanOrphanMediaResponseDto>(
    'scan_and_clean_orphan_media',
    input as unknown as InvokeArgs
  );
}

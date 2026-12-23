/* ============================================================================
   DungeonMaster — IPC Client de Empacotador de Campanhas (.dmpack) (Passo 41/50)
   Wrapper tipado para comandos IPC de exportação/importação via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import type {
  DmpackProgressEvent,
  ExportCampaignDmpackCommandDto,
  ExportCampaignDmpackResponseDto,
  ImportCampaignDmpackCommandDto,
  ImportCampaignDmpackResponseDto,
  InspectDmpackCommandDto,
  InspectDmpackResponseDto,
} from './types';

type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------
   Exporta uma campanha para um ficheiro .dmpack.
   -------------------------------------------------------------------------- */

export async function exportCampaignDmpack(
  input: ExportCampaignDmpackCommandDto
): Promise<ExportCampaignDmpackResponseDto> {
  return invoke<ExportCampaignDmpackResponseDto>(
    'export_campaign_dmpack',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Inspeciona um ficheiro .dmpack (preview seguro, sem extrair tudo).
   -------------------------------------------------------------------------- */

export async function inspectDmpackFile(
  input: InspectDmpackCommandDto
): Promise<InspectDmpackResponseDto> {
  return invoke<InspectDmpackResponseDto>(
    'inspect_dmpack_file',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Importa um ficheiro .dmpack (remapeamento de UUIDs, transação atómica).
   -------------------------------------------------------------------------- */

export async function importCampaignDmpack(
  input: ImportCampaignDmpackCommandDto
): Promise<ImportCampaignDmpackResponseDto> {
  return invoke<ImportCampaignDmpackResponseDto>(
    'import_campaign_dmpack',
    input as unknown as InvokeArgs
  );
}

/* --------------------------------------------------------------------------
   Ouve eventos de progresso `dmpack:progress` emitidos pelo backend.
   -------------------------------------------------------------------------- */

export type DmpackProgressListener = (event: DmpackProgressEvent) => void;

export type { DmpackProgressEvent };

export async function listenDmpackProgress(
  listener: DmpackProgressListener
): Promise<UnlistenFn> {
  const unlisten = await listen<DmpackProgressEvent>('dmpack:progress', (event) => {
    listener(event.payload);
  });
  return unlisten;
}
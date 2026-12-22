/* ============================================================================
   DungeonMaster — IPC Client de Planilhas (Passo 12/50)
   Wrapper tipado para comandos IPC de planilhas via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  CreateSpreadsheetCommand,
  CreateSpreadsheetResponse,
  DeleteSpreadsheetCommand,
  ExportSpreadsheetCommand,
  ExportSpreadsheetResponse,
  GetSpreadsheetResponse,
  ImportSpreadsheetCommand,
  ImportSpreadsheetResponse,
  ListSpreadsheetsResponse,
  ListTemplatesResponse,
  RenameSpreadsheetCommand,
  SaveSpreadsheetDataCommand,
  SaveSpreadsheetDataResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

export async function listSpreadsheets(campaignId: string): Promise<ListSpreadsheetsResponse> {
  return invoke<ListSpreadsheetsResponse>('list_spreadsheets', {
    campaign_id: campaignId,
  } as unknown as InvokeArgs);
}

export async function createSpreadsheet(
  input: CreateSpreadsheetCommand
): Promise<CreateSpreadsheetResponse> {
  return invoke<CreateSpreadsheetResponse>('create_spreadsheet', input as unknown as InvokeArgs);
}

export async function getSpreadsheet(id: string): Promise<GetSpreadsheetResponse> {
  return invoke<GetSpreadsheetResponse>('get_spreadsheet', {
    id,
  } as unknown as InvokeArgs);
}

export async function saveSpreadsheetData(
  input: SaveSpreadsheetDataCommand
): Promise<SaveSpreadsheetDataResponse> {
  return invoke<SaveSpreadsheetDataResponse>(
    'save_spreadsheet_data',
    input as unknown as InvokeArgs
  );
}

export async function renameSpreadsheet(input: RenameSpreadsheetCommand): Promise<{
  id: string;
  title: string;
  campaign_id: string;
  workbook_data_json: string;
  updated_at: string;
}> {
  return invoke<{
    id: string;
    title: string;
    campaign_id: string;
    workbook_data_json: string;
    updated_at: string;
  }>('rename_spreadsheet', input as unknown as InvokeArgs);
}

export async function deleteSpreadsheet(input: DeleteSpreadsheetCommand): Promise<void> {
  return invoke<void>('delete_spreadsheet', input as unknown as InvokeArgs);
}

export async function listSpreadsheetTemplates(): Promise<ListTemplatesResponse> {
  return invoke<ListTemplatesResponse>('list_spreadsheet_templates', {} as unknown as InvokeArgs);
}

export async function importSpreadsheet(
  input: ImportSpreadsheetCommand
): Promise<ImportSpreadsheetResponse> {
  return invoke<ImportSpreadsheetResponse>('import_spreadsheet', input as unknown as InvokeArgs);
}

export async function exportSpreadsheet(
  input: ExportSpreadsheetCommand
): Promise<ExportSpreadsheetResponse> {
  return invoke<ExportSpreadsheetResponse>('export_spreadsheet', input as unknown as InvokeArgs);
}

/* --------------------------------------------------------------------------  
   Diálogo de arquivos nativo (tauri-plugin-dialog via invoke).
   -------------------------------------------------------------------------- */

export async function openFileDialog(options?: {
  filters?: Array<{ name: string; extensions: string[] }>;
  defaultPath?: string;
  multiple?: boolean;
}): Promise<string | null> {
  const result = await invoke<string | null>('dialog_open', {
    filters: options?.filters,
    defaultPath: options?.defaultPath,
    multiple: options?.multiple ?? false,
  } as unknown as Record<string, unknown>);
  if (Array.isArray(result)) {
    return result.length > 0 ? result[0] : null;
  }
  return result ?? null;
}

export async function saveFileDialog(options?: {
  filters?: Array<{ name: string; extensions: string[] }>;
  defaultPath?: string;
}): Promise<string | null> {
  const result = await invoke<string | null>('dialog_save', {
    filters: options?.filters,
    defaultPath: options?.defaultPath,
  } as unknown as Record<string, unknown>);
  return result ?? null;
}

/* --------------------------------------------------------------------------  
   Fichas de personagens (Passo 15/50)
   -------------------------------------------------------------------------- */

import type {
  AppendEvolutionLogCommand,
  AppendEvolutionLogResponse,
  CreateCharacterSheetCommand,
  CreateCharacterSheetResponse,
  DeleteCharacterSheetCommand,
  GetCharacterSheetResponse,
  ListCharacterSheetsResponse,
  UploadSheetPortraitCommand,
  UploadSheetPortraitResponse,
  UploadSheetTokenCommand,
  UploadSheetTokenResponse,
  UpdateCharacterSheetCommand,
  UpdateCharacterSheetResponse,
} from './types';

export async function listCharacterSheets(
  campaignId: string,
  isNpc?: boolean
): Promise<ListCharacterSheetsResponse> {
  return invoke<ListCharacterSheetsResponse>('list_character_sheets', {
    campaign_id: campaignId,
    is_npc: isNpc,
  } as unknown as InvokeArgs);
}

export async function getCharacterSheet(id: string): Promise<GetCharacterSheetResponse> {
  return invoke<GetCharacterSheetResponse>('get_character_sheet', { id } as unknown as InvokeArgs);
}

export async function createCharacterSheet(
  input: CreateCharacterSheetCommand
): Promise<CreateCharacterSheetResponse> {
  return invoke<CreateCharacterSheetResponse>(
    'create_character_sheet',
    input as unknown as InvokeArgs
  );
}

export async function updateCharacterSheet(
  input: UpdateCharacterSheetCommand
): Promise<UpdateCharacterSheetResponse> {
  return invoke<UpdateCharacterSheetResponse>(
    'update_character_sheet',
    input as unknown as InvokeArgs
  );
}

export async function appendEvolutionLog(
  input: AppendEvolutionLogCommand
): Promise<AppendEvolutionLogResponse> {
  return invoke<AppendEvolutionLogResponse>('append_evolution_log', input as unknown as InvokeArgs);
}

export async function uploadSheetPortrait(
  input: UploadSheetPortraitCommand
): Promise<UploadSheetPortraitResponse> {
  return invoke<UploadSheetPortraitResponse>(
    'upload_sheet_portrait',
    input as unknown as InvokeArgs
  );
}

export async function uploadSheetToken(
  input: UploadSheetTokenCommand
): Promise<UploadSheetTokenResponse> {
  return invoke<UploadSheetTokenResponse>('upload_sheet_token', input as unknown as InvokeArgs);
}

export async function deleteCharacterSheet(input: DeleteCharacterSheetCommand): Promise<void> {
  return invoke<void>('delete_character_sheet', input as unknown as InvokeArgs);
}

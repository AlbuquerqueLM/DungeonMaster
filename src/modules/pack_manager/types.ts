/* ============================================================================
   DungeonMaster — Tipos de Empacotador de Campanhas (.dmpack) (Passo 41/50)
   Contratos TypeScript espelhando o backend Rust para exportação/importação
   portátil de campanhas no formato .dmpack.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Entidade de campanha no manifesto do .dmpack.
   -------------------------------------------------------------------------- */

export interface DmpackCampaignMeta {
  id: string;
  name: string;
  narrator: string;
  system_type: string;
  cover_image_path: string | null;
}

/* --------------------------------------------------------------------------
   Estatísticas de entidades empacotadas.
   -------------------------------------------------------------------------- */

export interface DmpackEntityCounts {
  campaigns: number;
  character_sheets: number;
  npcs: number;
  locations: number;
  maps: number;
  quests: number;
  narration_canvases: number;
  spreadsheets: number;
  assets_library: number;
  battles: number;
}

/* --------------------------------------------------------------------------
   Resultado da inspeção de um ficheiro .dmpack (preview seguro).
   -------------------------------------------------------------------------- */

export interface DmpackInspectResult {
  schema_version: string;
  app_version: string;
  campaign_name: string;
  system_type: string;
  narrator: string;
  entity_counts: DmpackEntityCounts;
  total_size_bytes: number;
  compatible: boolean;
  compatibility_message: string | null;
}

/* --------------------------------------------------------------------------
   Evento de progresso (emitido via Tauri `dmpack:progress`).
   -------------------------------------------------------------------------- */

export interface DmpackProgressEvent {
  stage: string;
  percentage: number;
  message: string;
}

/* --------------------------------------------------------------------------
   Comandos de entrada via IPC.
   -------------------------------------------------------------------------- */

export interface ExportCampaignDmpackCommandDto {
  campaign_id: string;
  destination_file_path: string;
}

export interface InspectDmpackCommandDto {
  file_path: string;
}

export interface ImportCampaignDmpackCommandDto {
  file_path: string;
  custom_campaign_name: string | null;
}

/* --------------------------------------------------------------------------
   Respostas via IPC.
   -------------------------------------------------------------------------- */

export interface ExportCampaignDmpackResponseDto {
  success: boolean;
  file_path: string;
  file_size_bytes: number;
  message: string;
}

export interface InspectDmpackResponseDto {
  success: boolean;
  inspect: DmpackInspectResult | null;
  message: string;
}

export interface ImportCampaignDmpackResponseDto {
  success: boolean;
  new_campaign_id: string | null;
  new_campaign_name: string;
  message: string;
}

/* --------------------------------------------------------------------------
   Estado da operação (exportação/importação).
   -------------------------------------------------------------------------- */

export type DmpackOperationKind = 'EXPORT' | 'IMPORT';

export interface DmpackOperationState {
  kind: DmpackOperationKind | null;
  running: boolean;
  progress: number;
  stage: string;
  message: string;
  error: string | null;
  result: ExportCampaignDmpackResponseDto | ImportCampaignDmpackResponseDto | null;
}

export const DEFAULT_DMPACK_OPERATION: DmpackOperationState = {
  kind: null,
  running: false,
  progress: 0,
  stage: '',
  message: '',
  error: null,
  result: null,
};

/* --------------------------------------------------------------------------
   Constantes do formato .dmpack.
   -------------------------------------------------------------------------- */

export const DMPACK_SCHEMA_VERSION = '1.0.0';
export const DMPACK_FILE_EXTENSION = '.dmpack';

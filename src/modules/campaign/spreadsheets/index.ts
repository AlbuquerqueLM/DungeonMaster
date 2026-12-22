/* ============================================================================
   DungeonMaster — Módulo Planilhas Barrel (Passo 12/50)
   ============================================================================ */

export type {
  SpreadsheetTemplateType,
  SpreadsheetTemplate,
  Spreadsheet,
  SpreadsheetSummary,
  CreateSpreadsheetCommand,
  CreateSpreadsheetResponse,
  GetSpreadsheetResponse,
  ListSpreadsheetsResponse,
  SaveSpreadsheetDataCommand,
  SaveSpreadsheetDataResponse,
  RenameSpreadsheetCommand,
  DeleteSpreadsheetCommand,
  ImportSpreadsheetCommand,
  ImportSpreadsheetResponse,
  ExportSpreadsheetCommand,
  ExportSpreadsheetResponse,
  ListTemplatesResponse,
  CellDataType,
  CellFormat,
  Cell,
  Sheet,
  WorkbookData,
  CellRange,
  SelectionState,
  ViewportState,
  DmError,
  /* Fichas de personagens (Passo 15/50) */
  SheetKind,
  CharacterSheet,
  CharacterSheetSummary,
  CropRect,
  CreateCharacterSheetCommand,
  CreateCharacterSheetResponse,
  GetCharacterSheetResponse,
  ListCharacterSheetsResponse,
  UpdateCharacterSheetCommand,
  UpdateCharacterSheetResponse,
  AppendEvolutionLogCommand,
  AppendEvolutionLogResponse,
  UploadSheetPortraitCommand,
  UploadSheetPortraitResponse,
  UploadSheetTokenCommand,
  UploadSheetTokenResponse,
  DeleteCharacterSheetCommand,
} from './types';

export {
  listSpreadsheets,
  createSpreadsheet,
  getSpreadsheet,
  saveSpreadsheetData,
  renameSpreadsheet,
  deleteSpreadsheet,
  listSpreadsheetTemplates,
  importSpreadsheet,
  exportSpreadsheet,
  openFileDialog,
  saveFileDialog,
  /* Fichas de personagens (Passo 15/50) */
  listCharacterSheets,
  getCharacterSheet,
  createCharacterSheet,
  updateCharacterSheet,
  appendEvolutionLog,
  uploadSheetPortrait,
  uploadSheetToken,
  deleteCharacterSheet,
} from './ipc';

export { useSpreadsheetStore } from './store';
export { useCharacterSheetStore } from './store';
export { SpreadsheetPage } from './page';

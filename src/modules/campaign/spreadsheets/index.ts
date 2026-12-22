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
} from './ipc';

export { useSpreadsheetStore } from './store';
export { SpreadsheetPage } from './page';

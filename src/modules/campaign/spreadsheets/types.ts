/* ============================================================================
   DungeonMaster — Tipos de Planilhas (Passo 12/50)
   Contratos TypeScript espelhando o backend Rust e o modelo de dados da
   engine de planilhas frontend.
   ============================================================================ */

export type SpreadsheetTemplateType =
  | 'blank'
  | 'treasury_economy'
  | 'calendar_time_control'
  | 'random_encounters_d100'
  | 'xp_evolution';

export interface SpreadsheetTemplate {
  key: SpreadsheetTemplateType;
  label: string;
  description: string;
}

export interface Spreadsheet {
  id: string;
  campaign_id: string;
  title: string;
  workbook_data_json: string;
  created_at: string;
  updated_at: string;
}

export interface SpreadsheetSummary {
  id: string;
  campaign_id: string;
  title: string;
  updated_at: string;
  sheet_count: number;
}

export interface CreateSpreadsheetCommand {
  campaign_id: string;
  title: string;
  template_type?: string;
}

export interface CreateSpreadsheetResponse {
  spreadsheet: Spreadsheet;
}

export interface GetSpreadsheetResponse {
  spreadsheet: Spreadsheet;
}

export interface ListSpreadsheetsResponse {
  spreadsheets: SpreadsheetSummary[];
}

export interface SaveSpreadsheetDataCommand {
  id: string;
  workbook_data_json: string;
}

export interface SaveSpreadsheetDataResponse {
  success: boolean;
  id: string;
}

export interface RenameSpreadsheetCommand {
  id: string;
  title: string;
}

export interface DeleteSpreadsheetCommand {
  id: string;
}

export interface ImportSpreadsheetCommand {
  campaign_id: string;
  title: string;
  file_path: string;
}

export interface ImportSpreadsheetResponse {
  spreadsheet: Spreadsheet;
}

export interface ExportSpreadsheetCommand {
  id: string;
  output_path: string;
}

export interface ExportSpreadsheetResponse {
  success: boolean;
  output_path: string;
}

export interface ListTemplatesResponse {
  templates: SpreadsheetTemplate[];
}

/* --------------------------------------------------------------------------  
   Modelo de dados da workbook (JSON armazenado no banco).
   -------------------------------------------------------------------------- */

export type CellDataType = 'string' | 'number' | 'boolean' | 'datetime' | 'empty' | 'error';

export interface CellFormat {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  fontSize?: number;
  fontFamily?: string;
  textColor?: string;
  backgroundColor?: string;
  horizontalAlign?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  wrapText?: boolean;
  numberFormat?: 'general' | 'number' | 'currency' | 'percent' | 'date' | 'text';
  currencySymbol?: string;
  borderTop?: 'none' | 'thin' | 'medium' | 'thick' | 'dotted';
  borderBottom?: 'none' | 'thin' | 'medium' | 'thick' | 'dotted';
  borderLeft?: 'none' | 'thin' | 'medium' | 'thick' | 'dotted';
  borderRight?: 'none' | 'thin' | 'medium' | 'thick' | 'dotted';
}

export interface Cell {
  ref: string; // ex: "A1", "B10"
  row: number;
  col: number;
  value: string | number | boolean | null;
  rawValue: string | number | boolean | null; // valor antes de formatação
  formula: string | null; // ex: "=SUM(A1:A10)"
  dataType: CellDataType;
  format: CellFormat;
}

export interface Sheet {
  id: string;
  name: string;
  sheetIndex: number;
  color?: string; // cor da aba
  cells: Map<string, Cell>; // key = "R:C" ou "A1"
  rowCount: number;
  colCount: number;
  colWidths: Map<number, number>; // key = col index, value = width in px
  rowHeights: Map<number, number>;
  mergedRanges: Array<{ startRow: number; startCol: number; endRow: number; endCol: number }>;
  freezeRows: number;
  freezeCols: number;
}

export interface WorkbookData {
  sheets: Sheet[];
  activeSheetId: string;
  template?: SpreadsheetTemplateType;
  createdAt: string;
  updatedAt: string;
}

/* --------------------------------------------------------------------------  
   Estado da seleção e viewport da planilha.
   -------------------------------------------------------------------------- */

export interface CellRange {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

export interface SelectionState {
  activeCell: { row: number; col: number } | null;
  selectedRange: CellRange | null;
  editedCell: { row: number; col: number } | null;
}

export interface ViewportState {
  scrollLeft: number;
  scrollTop: number;
  zoom: number;
}

/* --------------------------------------------------------------------------  
   Erros de IPC.
   -------------------------------------------------------------------------- */

export interface DmError {
  code: string;
  message: string;
}

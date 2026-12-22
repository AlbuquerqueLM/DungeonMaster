/* ============================================================================
   DungeonMaster — Store de Planilhas (Passo 12/50)
   Zustand store para estado reativo de pastas de trabalho, células, seleção
   e viewport da engine de planilhas.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  AppendEvolutionLogCommand,
  AppendEvolutionLogResponse,
  Cell,
  CellDataType,
  CellFormat,
  CharacterSheet,
  CharacterSheetSummary,
  CreateCharacterSheetCommand,
  SelectionState,
  Sheet,
  Spreadsheet,
  SpreadsheetSummary,
  UpdateCharacterSheetCommand,
  UploadSheetPortraitCommand,
  UploadSheetPortraitResponse,
  UploadSheetTokenCommand,
  UploadSheetTokenResponse,
  ViewportState,
  WorkbookData,
} from './types';
import {
  appendEvolutionLog,
  createCharacterSheet,
  deleteCharacterSheet,
  getCharacterSheet,
  listCharacterSheets,
  uploadSheetPortrait,
  uploadSheetToken,
  updateCharacterSheet,
} from './ipc';

export interface SpreadsheetStore {
  // Planilha ativa
  activeSpreadsheet: Spreadsheet | null;
  spreadsheets: SpreadsheetSummary[];
  isLoading: boolean;

  // Workbook data (estrutura de células, fórmulas, formatação)
  workbook: WorkbookData | null;
  sheets: Sheet[];
  activeSheet: Sheet | null;

  // Seleção e viewport
  selection: SelectionState;
  viewport: ViewportState;

  // Modo de edição de célula
  editMode: boolean;
  editValue: string;

  // Autosave
  isSaving: boolean;
  lastSavedAt: Date | null;
  saveDebounceTimer: ReturnType<typeof setTimeout> | null;

  // Ações
  setSpreadsheets: (spreadsheets: SpreadsheetSummary[]) => void;
  setActiveSpreadsheet: (spreadsheet: Spreadsheet | null) => void;
  setLoading: (loading: boolean) => void;
  loadWorkbook: (spreadsheet: Spreadsheet) => void;
  saveWorkbook: () => Promise<void>;
  setWorkbook: (workbook: WorkbookData) => void;
  setCellValue: (
    sheetId: string,
    row: number,
    col: number,
    value: string | number | boolean | null,
    dataType?: CellDataType
  ) => void;
  setCellFormula: (sheetId: string, row: number, col: number, formula: string | null) => void;
  setCellFormat: (sheetId: string, row: number, col: number, format: Partial<CellFormat>) => void;
  addSheet: (name?: string) => void;
  renameSheet: (sheetId: string, name: string) => void;
  removeSheet: (sheetId: string) => void;
  setActiveSheet: (sheetId: string) => void;
  setSelection: (selection: SelectionState) => void;
  setViewport: (viewport: Partial<ViewportState>) => void;
  setEditMode: (editMode: boolean, value?: string) => void;
  setEditValue: (value: string) => void;
  setSaving: (saving: boolean) => void;
  setLastSavedAt: (date: Date | null) => void;
  setSaveDebounceTimer: (timer: ReturnType<typeof setTimeout> | null) => void;
  clearSaveTimer: () => void;
  clear: () => void;
}

const DEFAULT_VIEWPORT: ViewportState = { scrollLeft: 0, scrollTop: 0, zoom: 1 };

const DEFAULT_SELECTION: SelectionState = {
  activeCell: null,
  selectedRange: null,
  editedCell: null,
};

export const useSpreadsheetStore = create<SpreadsheetStore>()(
  immer((set, get) => ({
    activeSpreadsheet: null,
    spreadsheets: [],
    isLoading: false,
    workbook: null,
    sheets: [],
    activeSheet: null,
    selection: DEFAULT_SELECTION,
    viewport: DEFAULT_VIEWPORT,
    editMode: false,
    editValue: '',
    isSaving: false,
    lastSavedAt: null,
    saveDebounceTimer: null,

    setSpreadsheets: (spreadsheets) => set({ spreadsheets }),

    setActiveSpreadsheet: (spreadsheet) => set({ activeSpreadsheet: spreadsheet }),

    setLoading: (loading) => set({ isLoading: loading }),

    loadWorkbook: (spreadsheet) => {
      try {
        const workbook: WorkbookData = spreadsheet.workbook_data_json
          ? JSON.parse(spreadsheet.workbook_data_json)
          : {
              sheets: [
                {
                  id: 'sheet-1',
                  name: 'Plan1',
                  sheetIndex: 0,
                  cells: new Map(),
                  rowCount: 0,
                  colCount: 0,
                  colWidths: new Map(),
                  rowHeights: new Map(),
                  mergedRanges: [],
                  freezeRows: 0,
                  freezeCols: 0,
                },
              ],
              activeSheetId: 'sheet-1',
              createdAt: spreadsheet.created_at,
              updatedAt: spreadsheet.updated_at,
            };

        const sheets = workbook.sheets;
        const activeSheet =
          sheets.find((s) => s.id === workbook.activeSheetId) ?? sheets[0] ?? null;

        set({
          activeSpreadsheet: spreadsheet,
          workbook,
          sheets,
          activeSheet,
          selection: DEFAULT_SELECTION,
        });
      } catch (err) {
        console.error('Erro ao carregar workbook:', err);
      }
    },

    saveWorkbook: async () => {
      const { activeSpreadsheet, workbook, clearSaveTimer, setSaving, setLastSavedAt } = get();
      if (!activeSpreadsheet?.id || !workbook) return;

      clearSaveTimer();
      setSaving(true);

      try {
        const { saveSpreadsheetData } = await import('./ipc');
        await saveSpreadsheetData({
          id: activeSpreadsheet.id,
          workbook_data_json: JSON.stringify(workbook),
        });
        setLastSavedAt(new Date());
      } catch (err) {
        console.error('Erro ao salvar planilha:', err);
      } finally {
        setSaving(false);
      }
    },

    setWorkbook: (workbook) => set({ workbook }),

    setCellValue: (sheetId, row, col, value, dataType = 'string') => {
      set((state) => {
        const sheet = state.sheets.find((s) => s.id === sheetId);
        if (!sheet) return;

        const ref = `${String.fromCharCode(65 + col)}${row + 1}`;
        const cellKey = `${row}:${col}`;
        const cells = new Map(sheet.cells);

        const cell: Cell = {
          ref,
          row,
          col,
          value,
          rawValue: value,
          formula: null,
          dataType,
          format: {},
        };
        cells.set(cellKey, cell);

        state.sheets = state.sheets.map((s) => (s.id === sheetId ? { ...s, cells } : s));
      });
    },

    setCellFormula: (sheetId, row, col, formula) => {
      set((state) => {
        const sheet = state.sheets.find((s) => s.id === sheetId);
        if (!sheet) return;

        const cellKey = `${row}:${col}`;
        const cells = new Map(sheet.cells);
        const existing = cells.get(cellKey);

        cells.set(cellKey, {
          ...(existing ?? {
            ref: `${String.fromCharCode(65 + col)}${row + 1}`,
            row,
            col,
            value: null,
            rawValue: null,
            dataType: 'string',
            format: {},
          }),
          formula,
        });

        state.sheets = state.sheets.map((s) => (s.id === sheetId ? { ...s, cells } : s));
      });
    },

    setCellFormat: (sheetId, row, col, formatUpdates) => {
      set((state) => {
        const sheet = state.sheets.find((s) => s.id === sheetId);
        if (!sheet) return;

        const cellKey = `${row}:${col}`;
        const cells = new Map(sheet.cells);
        const existing = cells.get(cellKey);

        cells.set(cellKey, {
          ...(existing ?? {
            ref: `${String.fromCharCode(65 + col)}${row + 1}`,
            row,
            col,
            value: null,
            rawValue: null,
            formula: null,
            dataType: 'string',
            format: {},
          }),
          format: {
            ...(existing?.format ?? {}),
            ...formatUpdates,
          },
        });

        state.sheets = state.sheets.map((s) => (s.id === sheetId ? { ...s, cells } : s));
      });
    },

    addSheet: (name = 'Nova Planilha') => {
      set((state) => {
        const sheetIndex = state.sheets.length;
        const sheet: Sheet = {
          id: `sheet-${Date.now()}`,
          name,
          sheetIndex,
          cells: new Map(),
          rowCount: 0,
          colCount: 0,
          colWidths: new Map(),
          rowHeights: new Map(),
          mergedRanges: [],
          freezeRows: 0,
          freezeCols: 0,
        };

        state.sheets = [...state.sheets, sheet];
        state.workbook = {
          ...state.workbook!,
          sheets: state.sheets,
          activeSheetId: sheet.id,
          updatedAt: new Date().toISOString(),
        };
        state.activeSheet = sheet;
      });
    },

    renameSheet: (sheetId, name) => {
      set((state) => {
        state.sheets = state.sheets.map((s) => (s.id === sheetId ? { ...s, name } : s));
        state.activeSheet =
          state.activeSheet?.id === sheetId ? { ...state.activeSheet, name } : state.activeSheet;
      });
    },

    removeSheet: (sheetId) => {
      set((state) => {
        state.sheets = state.sheets.filter((s) => s.id !== sheetId);
        if (state.activeSheet?.id === sheetId) {
          state.activeSheet = state.sheets[0] ?? null;
          state.workbook = {
            ...state.workbook!,
            activeSheetId: state.activeSheet?.id ?? '',
            sheets: state.sheets,
          };
        }
      });
    },

    setActiveSheet: (sheetId) => {
      set((state) => {
        state.activeSheet = state.sheets.find((s) => s.id === sheetId) ?? null;
        state.workbook = {
          ...state.workbook!,
          activeSheetId: sheetId,
        };
      });
    },

    setSelection: (selection) => set({ selection }),

    setViewport: (viewport) =>
      set((state) => {
        state.viewport = { ...state.viewport, ...viewport };
      }),

    setEditMode: (editMode, value) =>
      set((state) => {
        state.editMode = editMode;
        if (value !== undefined) state.editValue = value;
      }),

    setEditValue: (value) => set({ editValue: value }),

    setSaving: (saving) => set({ isSaving: saving }),

    setLastSavedAt: (date) => set({ lastSavedAt: date }),

    setSaveDebounceTimer: (timer) => set({ saveDebounceTimer: timer }),

    clearSaveTimer: () => {
      const { saveDebounceTimer } = get();
      if (saveDebounceTimer) {
        clearTimeout(saveDebounceTimer);
        set({ saveDebounceTimer: null });
      }
    },

    clear: () =>
      set({
        activeSpreadsheet: null,
        spreadsheets: [],
        workbook: null,
        sheets: [],
        activeSheet: null,
        selection: DEFAULT_SELECTION,
        viewport: DEFAULT_VIEWPORT,
        editMode: false,
        editValue: '',
        isSaving: false,
        lastSavedAt: null,
        saveDebounceTimer: null,
      }),
  }))
);

/* ============================================================================
   Fichas de personagens - Store (Passo 15/50)
   Estado reativo e acoes assincronas sobre os comandos IPC de fichas.
   ============================================================================ */

export interface CharacterSheetStore {
  sheets: CharacterSheetSummary[];
  activeSheet: CharacterSheet | null;
  isLoading: boolean;
  error: string | null;

  setSheets: (sheets: CharacterSheetSummary[]) => void;
  setActiveSheet: (sheet: CharacterSheet | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;

  fetchSheets: (campaignId: string, isNpc?: boolean) => Promise<void>;
  createSheet: (input: CreateCharacterSheetCommand) => Promise<CharacterSheet>;
  updateSheet: (input: UpdateCharacterSheetCommand) => Promise<CharacterSheet>;
  deleteSheet: (id: string) => Promise<void>;
  selectSheet: (id: string) => Promise<void>;
  appendEvolutionLog: (input: AppendEvolutionLogCommand) => Promise<AppendEvolutionLogResponse>;
  uploadPortrait: (input: UploadSheetPortraitCommand) => Promise<UploadSheetPortraitResponse>;
  uploadToken: (input: UploadSheetTokenCommand) => Promise<UploadSheetTokenResponse>;

  clear: () => void;
}

export const useCharacterSheetStore = create<CharacterSheetStore>()(
  immer((set) => ({
    sheets: [],
    activeSheet: null,
    isLoading: false,
    error: null,

    setSheets: (sheets) => set({ sheets }),

    setActiveSheet: (sheet) => set({ activeSheet: sheet }),

    setLoading: (loading) => set({ isLoading: loading }),

    setError: (error) => set({ error }),

    clearError: () => set({ error: null }),

    fetchSheets: async (campaignId, isNpc) => {
      set({ isLoading: true, error: null });
      try {
        const { sheets } = await listCharacterSheets(campaignId, isNpc);
        set({ sheets, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar fichas',
          isLoading: false,
        });
      }
    },

    createSheet: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const { sheet } = await createCharacterSheet(input);
        set((state) => ({
          sheets: [...state.sheets, sheet],
          isLoading: false,
          activeSheet: sheet,
        }));
        return sheet;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao criar ficha',
          isLoading: false,
        });
        throw err;
      }
    },

    updateSheet: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const { sheet } = await updateCharacterSheet(input);
        set((state) => ({
          sheets: state.sheets.map((s) => (s.id === sheet.id ? sheet : s)),
          activeSheet: state.activeSheet?.id === sheet.id ? sheet : state.activeSheet,
          isLoading: false,
        }));
        return sheet;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao atualizar ficha',
          isLoading: false,
        });
        throw err;
      }
    },

    deleteSheet: async (id) => {
      set({ isLoading: true, error: null });
      try {
        await deleteCharacterSheet({ id });
        set((state) => ({
          sheets: state.sheets.filter((s) => s.id !== id),
          activeSheet: state.activeSheet?.id === id ? null : state.activeSheet,
          isLoading: false,
        }));
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao excluir ficha',
          isLoading: false,
        });
        throw err;
      }
    },

    selectSheet: async (id) => {
      set({ isLoading: true, error: null });
      try {
        const { sheet } = await getCharacterSheet(id);
        set({ activeSheet: sheet, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar ficha',
          isLoading: false,
        });
        throw err;
      }
    },

    appendEvolutionLog: async (input) => {
      set({ error: null });
      try {
        return await appendEvolutionLog(input);
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao registrar XP' });
        throw err;
      }
    },

    uploadPortrait: async (input) => {
      set({ error: null });
      try {
        const res = await uploadSheetPortrait(input);
        set((state) => ({
          sheets: state.sheets.map((s) =>
            s.id === input.sheet_id ? { ...s, portrait_path: res.portrait_path } : s
          ),
          activeSheet:
            state.activeSheet?.id === input.sheet_id
              ? { ...state.activeSheet, portrait_path: res.portrait_path }
              : state.activeSheet,
        }));
        return res;
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao enviar retrato' });
        throw err;
      }
    },

    uploadToken: async (input) => {
      set({ error: null });
      try {
        const res = await uploadSheetToken(input);
        set((state) => ({
          sheets: state.sheets.map((s) =>
            s.id === input.sheet_id ? { ...s, token_path: res.token_path } : s
          ),
          activeSheet:
            state.activeSheet?.id === input.sheet_id
              ? { ...state.activeSheet, token_path: res.token_path }
              : state.activeSheet,
        }));
        return res;
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao enviar token' });
        throw err;
      }
    },

    clear: () =>
      set({
        sheets: [],
        activeSheet: null,
        isLoading: false,
        error: null,
      }),
  }))
);

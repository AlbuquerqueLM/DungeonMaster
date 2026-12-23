/* ============================================================================
   DungeonMaster — Store de Empacotador de Campanhas (.dmpack) (Passo 41/50)
   Zustand store para estado de operações de exportação/importação .dmpack.
   ============================================================================ */

import { create } from 'zustand';
import {
  DmpackOperationState,
  DEFAULT_DMPACK_OPERATION,
  ExportCampaignDmpackResponseDto,
  ImportCampaignDmpackResponseDto,
  DmpackOperationKind,
} from './types';

export interface PackManagerState {
  operation: DmpackOperationState;
  lastExportResult: ExportCampaignDmpackResponseDto | null;
  lastImportResult: ImportCampaignDmpackResponseDto | null;

  setOperationKind: (kind: DmpackOperationKind | null) => void;
  startOperation: () => void;
  updateProgress: (progress: number, stage: string, message: string) => void;
  setError: (error: string | null) => void;
  completeOperation: (
    result: ExportCampaignDmpackResponseDto | ImportCampaignDmpackResponseDto | null
  ) => void;
  resetOperation: () => void;
}

export const usePackManagerStore = create<PackManagerState>((set) => ({
  operation: { ...DEFAULT_DMPACK_OPERATION },
  lastExportResult: null,
  lastImportResult: null,

  setOperationKind: (kind) =>
    set((state) => ({
      operation: { ...state.operation, kind },
    })),

  startOperation: () =>
    set((state) => ({
      operation: {
        ...state.operation,
        running: true,
        progress: 0,
        stage: '',
        message: '',
        error: null,
        result: null,
      },
    })),

  updateProgress: (progress, stage, message) =>
    set((state) => ({
      operation: {
        ...state.operation,
        progress,
        stage,
        message,
      },
    })),

  setError: (error) =>
    set((state) => ({
      operation: {
        ...state.operation,
        running: false,
        error,
      },
    })),

  completeOperation: (result) =>
    set((state) => {
      const isExport = result?.success && 'file_path' in result;
      return {
        operation: {
          ...state.operation,
          running: false,
          progress: 100,
          result,
        },
        lastExportResult: isExport
          ? (result as ExportCampaignDmpackResponseDto)
          : state.lastExportResult,
        lastImportResult: !isExport
          ? (result as ImportCampaignDmpackResponseDto)
          : state.lastImportResult,
      };
    }),

  resetOperation: () =>
    set(() => ({
      operation: { ...DEFAULT_DMPACK_OPERATION },
    })),
}));

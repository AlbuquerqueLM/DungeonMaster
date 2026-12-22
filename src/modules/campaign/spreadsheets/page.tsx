/* ============================================================================
   DungeonMaster — Página Planilhas (Passo 12/50)
   Ambiente de planilhas eletrônicas estilo Excel/LibreOffice Calc integrado
   ao banco SQLite, com engine própria de células, fórmulas, formatação,
   atalhos de teclado, autosave e importação/exportação .xlsx/.csv.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import {
  listSpreadsheets,
  createSpreadsheet,
  getSpreadsheet,
  deleteSpreadsheet,
  importSpreadsheet,
  openFileDialog,
  useSpreadsheetStore,
  type SpreadsheetSummary,
} from '.';
import { Button } from '@shared/components/ui';
import { Input } from '@shared/components/ui';
import { EmptyState } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import { SpreadsheetGrid } from './components/SpreadsheetGrid';
import { FormulaBar } from './components/FormulaBar';
import { Toolbar } from './components/Toolbar';
import { SheetTabs } from './components/SheetTabs';
import { SpreadsheetFileManager } from './components/SpreadsheetFileManager';

const AUTOSAVE_DEBOUNCE_MS = 1500;

export function SpreadsheetPage() {
  const { activeCampaignId, setActiveCampaign, campaigns } = useCampaignStore();

  const {
    activeSpreadsheet,
    spreadsheets,
    workbook,
    sheets,
    activeSheet,
    selection,
    viewport,
    editMode,
    editValue,
    isSaving,
    lastSavedAt,
    setSpreadsheets,
    setActiveSpreadsheet,
    setLoading,
    loadWorkbook,
    saveWorkbook,
    setSelection,
    setViewport,
    setEditMode,
    setEditValue,
    clearSaveTimer,
    setSaveDebounceTimer,
    clear,
  } = useSpreadsheetStore();

  const [isCreating, setIsCreating] = useState(false);
  const [newSheetTitle, setNewSheetTitle] = useState('');

  const loadSpreadsheets = useCallback(async () => {
    if (!activeCampaignId) return;
    try {
      setLoading(true);
      const response = await listSpreadsheets(activeCampaignId);
      setSpreadsheets(response.spreadsheets);
    } catch (err) {
      console.error('Erro ao carregar planilhas:', err);
    } finally {
      setLoading(false);
    }
  }, [activeCampaignId, setLoading, setSpreadsheets]);

  // Criar nova planilha
  const handleCreateSpreadsheet = useCallback(async () => {
    if (!activeCampaignId || !newSheetTitle.trim()) return;
    setIsCreating(true);
    try {
      const response = await createSpreadsheet({
        campaign_id: activeCampaignId,
        title: newSheetTitle,
        template_type: 'blank',
      });
      setIsCreating(false);
      setNewSheetTitle('');
      await loadSpreadsheets();
      const spreadsheet = response.spreadsheet;
      const detail = await getSpreadsheet(spreadsheet.id);
      loadWorkbook(detail.spreadsheet);
      setActiveSpreadsheet(detail.spreadsheet);
    } catch (err) {
      console.error('Erro ao criar planilha:', err);
      setIsCreating(false);
    }
  }, [activeCampaignId, newSheetTitle, loadSpreadsheets, loadWorkbook, setActiveSpreadsheet]);

  // Abrir planilha existente
  const handleOpenSpreadsheet = useCallback(
    async (spreadsheet: SpreadsheetSummary) => {
      try {
        setLoading(true);
        const detail = await getSpreadsheet(spreadsheet.id);
        loadWorkbook(detail.spreadsheet);
        setActiveSpreadsheet(detail.spreadsheet);
      } catch (err) {
        console.error('Erro ao abrir planilha:', err);
      } finally {
        setLoading(false);
      }
    },
    [loadWorkbook, setActiveSpreadsheet, setLoading]
  );

  // Salvar workbook (autosave debounced)
  const handleSaveWorkbook = useCallback(async () => {
    await saveWorkbook();
  }, [saveWorkbook]);

  // Autosave com debounce de 1500ms
  useEffect(() => {
    if (!activeSpreadsheet?.id || !workbook) return;

    clearSaveTimer();
    const timer = setTimeout(() => {
      handleSaveWorkbook();
    }, AUTOSAVE_DEBOUNCE_MS);
    setSaveDebounceTimer(timer);

    return () => {
      clearTimeout(timer);
    };
  }, [workbook, activeSpreadsheet?.id, clearSaveTimer, setSaveDebounceTimer, handleSaveWorkbook]);

  // Salvar forçado via Ctrl+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSaveWorkbook();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSaveWorkbook]);

  // Carregar planilhas quando a campanha muda
  useEffect(() => {
    if (activeCampaignId) {
      loadSpreadsheets();
    } else {
      clear();
    }
  }, [activeCampaignId, loadSpreadsheets, clear]);

  const activeCampaign = campaigns.find((c) => c.id === activeCampaignId);
  const campaignName = activeCampaign?.name || '';

  if (campaigns.length === 0 && !activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="dm-font-display dm-text-3xl dm-text-primary mb-2">Planilhas</h1>
              <p className="dm-text-secondary">Planilhas eletrônicas para sua campanha de RPG.</p>
            </div>
          </div>
          <EmptyState
            icon="📊"
            title="Nenhuma campanha ainda"
            description="Crie sua primeira campanha para começar a usar planilhas."
          />
        </div>
      </div>
    );
  }

  if (!activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-8 flex flex-col gap-6">
            <div>
              <h1 className="dm-font-display dm-text-3xl dm-text-primary mb-2">Planilhas</h1>
              <p className="dm-text-secondary">
                Selecione uma campanha para acessar suas planilhas.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {campaigns.map((campaign) => (
                <div
                  key={campaign.id}
                  className="dm-bg-slate dm-border-subtle hover:dm-shadow-lg cursor-pointer rounded-lg border p-5 transition-all"
                  onClick={() => setActiveCampaign(campaign.id)}
                >
                  <h3 className="dm-font-display dm-text-lg dm-text-primary">{campaign.name}</h3>
                  <p className="dm-text-sm dm-text-muted">{campaign.narrator}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dm-bg-obsidian relative flex h-full w-full flex-col overflow-hidden">
      {/* Cabeçalho */}
      <header className="dm-bg-elevated dm-border-subtle flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveCampaign(null)}
            className="dm-text-muted hover:dm-text-primary p-1 transition-colors"
            aria-label="Voltar"
          >
            ←
          </button>
          <div>
            <h1 className="dm-font-display dm-text-lg dm-text-primary">
              Planilhas — {campaignName}
            </h1>
            <p className="dm-text-xs dm-text-muted">
              Gerencie pastas de trabalho, dados e cálculos da campanha.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadSpreadsheets} leftIcon="🔄">
            Atualizar
          </Button>
          {isCreating ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreateSpreadsheet();
              }}
              className="flex items-center gap-2"
            >
              <Input
                value={newSheetTitle}
                onChange={(e) => setNewSheetTitle(e.target.value)}
                placeholder="Nome da planilha..."
                className="w-48 text-xs"
              />
              <Button
                variant="primary-gold"
                size="sm"
                disabled={!newSheetTitle.trim()}
                onClick={handleCreateSpreadsheet}
              >
                Criar
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setIsCreating(false)}>
                Cancelar
              </Button>
            </form>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => setIsCreating(true)} leftIcon="✚">
                Nova Planilha
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon="📥"
                onClick={async () => {
                  const file = await openFileDialog({
                    filters: [
                      {
                        name: 'Planilhas e CSV',
                        extensions: ['xlsx', 'xls', 'ods', 'csv'],
                      },
                    ],
                  });
                  if (!file || !activeCampaignId) return;
                  try {
                    const response = await importSpreadsheet({
                      campaign_id: activeCampaignId,
                      title: file.split(/[/\\]/).pop() || 'Importada',
                      file_path: file,
                    });
                    await loadSpreadsheets();
                    const detail = await getSpreadsheet(response.spreadsheet.id);
                    loadWorkbook(detail.spreadsheet);
                    setActiveSpreadsheet(detail.spreadsheet);
                  } catch (err) {
                    console.error('Erro ao importar:', err);
                  }
                }}
              >
                Importar
              </Button>
            </>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-hidden">
        {activeSpreadsheet ? (
          <>
            {/* FileManager lateral (toggle) */}
            <div className="flex h-full">
              {/* Gerenciador de arquivos (colapsável) */}
              <div className="dm-bg-slate dm-border-r border-subtle hidden w-80 flex-col lg:flex">
                <SpreadsheetFileManager
                  spreadsheets={spreadsheets}
                  activeSpreadsheetId={activeSpreadsheet.id}
                  onOpen={handleOpenSpreadsheet}
                  onDelete={async (id: string) => {
                    if (window.confirm('Tem certeza que deseja excluir esta planilha?')) {
                      await deleteSpreadsheet({ id });
                      await loadSpreadsheets();
                      if (activeSpreadsheet.id === id) {
                        setActiveSpreadsheet(null);
                        clear();
                      }
                    }
                  }}
                />
              </div>

              {/* Área principal da planilha */}
              <div className="relative flex flex-1 flex-col overflow-hidden">
                {/* Toolbar de formatação */}
                <Toolbar
                  selection={selection}
                  setCellFormat={(format) => {
                    const { activeSheet: sheet } = useSpreadsheetStore.getState();
                    if (sheet && selection.activeCell) {
                      const store = useSpreadsheetStore.getState();
                      store.setCellFormat(
                        sheet.id,
                        selection.activeCell.row,
                        selection.activeCell.col,
                        format
                      );
                    }
                  }}
                />

                {/* Barra de fórmulas (fx) */}
                <FormulaBar
                  editMode={editMode}
                  editValue={editValue}
                  activeCell={selection.activeCell}
                  onEditChange={setEditValue}
                  onToggleEdit={setEditMode}
                  onConfirm={() => {
                    const store = useSpreadsheetStore.getState();
                    const { activeSheet: sheet, selection: sel } = store;
                    if (sheet && sel.activeCell && editValue !== '') {
                      const isFormula = editValue.startsWith('=');
                      store.setCellFormula(
                        sheet.id,
                        sel.activeCell.row,
                        sel.activeCell.col,
                        isFormula ? editValue : null
                      );
                      store.setCellValue(
                        sheet.id,
                        sel.activeCell.row,
                        sel.activeCell.col,
                        isFormula ? '' : editValue,
                        isFormula ? 'string' : 'string'
                      );
                    }
                    store.setEditMode(false);
                  }}
                  onCancel={() => setEditMode(false)}
                />

                {/* Grade de células */}
                <div className="dm-bg-obsidian relative flex-1 overflow-auto">
                  <SpreadsheetGrid
                    activeSheet={activeSheet}
                    selection={selection}
                    editMode={editMode}
                    viewport={viewport}
                    onCellSelect={(row, col) => {
                      setSelection({
                        activeCell: { row, col },
                        selectedRange: { startRow: row, startCol: col, endRow: row, endCol: col },
                        editedCell: null,
                      });
                      setEditMode(false);
                    }}
                    onCellDoubleClick={(row, col) => {
                      const store = useSpreadsheetStore.getState();
                      setSelection({
                        ...store.selection,
                        activeCell: { row, col },
                        editedCell: { row, col },
                      });
                      setEditMode(true, '');
                    }}
                    onViewportChange={setViewport}
                  />
                </div>

                {/* Abas de planilha (inferior) */}
                <SheetTabs
                  sheets={sheets}
                  activeSheetId={activeSheet?.id ?? ''}
                  onSheetSelect={(sheetId) => {
                    const store = useSpreadsheetStore.getState();
                    store.setActiveSheet(sheetId);
                  }}
                  onAddSheet={() => {
                    const store = useSpreadsheetStore.getState();
                    store.addSheet();
                  }}
                />

                {/* Indicador de salvamento */}
                {isSaving && (
                  <div className="bg-crimson/10 border-crimson/30 text-crimson absolute bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border px-4 py-2 text-xs">
                    <span className="animate-pulse">●</span>
                    Salvando...
                  </div>
                )}
                {lastSavedAt && (
                  <div className="bg-slate/50 border-subtle text-muted absolute bottom-6 right-6 z-50 flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs">
                    <RpgIcon name="game-icons:save" size="xs" variant="default" />
                    <span>Salvo em {lastSavedAt.toLocaleTimeString('pt-BR')}</span>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center">
            <EmptyState
              icon="📊"
              title="Nenhuma planilha aberta"
              description="Crie ou selecione uma planilha para começar a editar."
            />
          </div>
        )}
      </div>
    </div>
  );
}

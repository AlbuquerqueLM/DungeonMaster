/* ============================================================================
   DungeonMaster — SpreadsheetFileManager (Passo 12/50)
   Sidebar com lista de pastas de trabalho da campanha.
   ============================================================================ */

import { useCallback } from 'react';
import { RpgIcon } from '@shared/components/icons';
import { Input } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import type { SpreadsheetSummary } from '../types';

interface SpreadsheetFileManagerProps {
  spreadsheets: SpreadsheetSummary[];
  activeSpreadsheetId: string;
  onOpen: (spreadsheet: SpreadsheetSummary) => void;
  onDelete: (id: string) => void;
}

export function SpreadsheetFileManager({
  spreadsheets,
  activeSpreadsheetId,
  onOpen,
  onDelete,
}: SpreadsheetFileManagerProps) {
  const handleOpen = useCallback((s: SpreadsheetSummary) => onOpen(s), [onOpen]);

  const handleDelete = useCallback(
    (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      onDelete(id);
    },
    [onDelete]
  );

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="dm-bg-elevated dm-border-subtle flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <RpgIcon name="game-icons:file" size="sm" variant="default" />
          <h3 className="dm-font-display dm-text-sm dm-text-primary">Pastas de Trabalho</h3>
        </div>
        <Badge variant="slate" className="dm-text-[10px]">
          {spreadsheets.length}
        </Badge>
      </div>

      <div className="space-y-2 p-3">
        <Input placeholder="Buscar planilhas…" className="text-xs" />
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {spreadsheets.length === 0 ? (
          <div className="dm-text-xs dm-text-muted flex items-center justify-center py-8">
            Nenhuma planilha ainda
          </div>
        ) : (
          spreadsheets.map((sheet) => {
            const isActive = sheet.id === activeSpreadsheetId;
            return (
              <button
                key={sheet.id}
                onClick={() => handleOpen(sheet)}
                onMouseDown={(e) => {
                  if (e.button !== 0) return;
                }}
                className={[
                  'flex items-center gap-3 rounded-md border p-2.5 text-left text-sm transition-colors',
                  isActive
                    ? 'bg-gold/20 border-gold/50 text-gold'
                    : 'dm-text-secondary hover:dm-text-primary hover:bg-interactive/50 border-transparent',
                ].join('')}
              >
                <RpgIcon name="game-icons:spreadsheet" size="xs" variant="default" />
                <div className="min-w-0 flex-1">
                  <div className="dm-font-ui truncate">{sheet.title}</div>
                  <div className="dm-text-[10px] dm-text-muted truncate">
                    {new Date(sheet.updated_at).toLocaleDateString('pt-BR')}
                  </div>
                </div>
                <button
                  onClick={(e) => handleDelete(e, sheet.id)}
                  className="dm-text-crimson hover:dm-bg-crimson/10 rounded p-1 opacity-0 group-hover:opacity-100"
                  aria-label={`Excluir ${sheet.title}`}
                >
                  ✕
                </button>
              </button>
            );
          })
        )}
      </div>

      <div className="border-subtle mt-auto border-t p-3">
        <div className="dm-bg-slate/30 border-subtle/50 rounded-md border p-2">
          <p className="dm-text-[10px] dm-text-muted mb-1">Dicas:</p>
          <ul className="dm-text-[10px] dm-text-muted list-inside list-disc space-y-1">
            <li>Ctrl+S para salvar</li>
            <li>F2 para editar célula</li>
            <li>Arrastar para selecionar intervalo</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

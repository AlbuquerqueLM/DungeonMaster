/* ============================================================================
   DungeonMaster — SpreadsheetGrid (Passo 12/50)
   Grade de células renderizada com seleção, edição e formatação.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Cell, SelectionState, Sheet, ViewportState } from '../types';

const VISIBLE_ROWS = 40;
const VISIBLE_COLS = 20;
const CELL_HEIGHT = 30;
const CELL_WIDTH = 80;
const HEADER_HEIGHT = 30;
const ROW_HEADER_WIDTH = 50;

interface SpreadsheetGridProps {
  activeSheet: Sheet | null;
  selection: SelectionState;
  editMode: boolean;
  viewport: ViewportState;
  onCellSelect: (row: number, col: number) => void;
  onCellDoubleClick: (row: number, col: number) => void;
  onViewportChange: (viewport: Partial<ViewportState>) => void;
}

export function SpreadsheetGrid({
  activeSheet,
  selection,
  editMode,
  viewport,
  onCellSelect,
  onCellDoubleClick,
  onViewportChange,
}: SpreadsheetGridProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [scrollLeft, setScrollLeft] = useState(viewport.scrollLeft);
  const [scrollTop, setScrollTop] = useState(viewport.scrollTop);

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const target = e.currentTarget;
      setScrollLeft(target.scrollLeft);
      setScrollTop(target.scrollTop);
      onViewportChange({ scrollLeft: target.scrollLeft, scrollTop: target.scrollTop });
    },
    [onViewportChange]
  );

  const colLetter = (col: number): string => {
    let result = '';
    let n = col + 1;
    while (n > 0) {
      result = String.fromCharCode(((n - 1) % 26) + 65) + result;
      n = Math.floor((n - 1) / 26);
    }
    return result;
  };

  const getCell = (row: number, col: number): Cell | undefined => {
    if (!activeSheet) return undefined;
    return activeSheet.cells.get(`${row}:${col}`);
  };

  const isCellSelected = (row: number, col: number): boolean => {
    if (!selection.selectedRange) return false;
    return (
      row >= selection.selectedRange.startRow &&
      row <= selection.selectedRange.endRow &&
      col >= selection.selectedRange.startCol &&
      col <= selection.selectedRange.endCol
    );
  };

  const isActiveCell = (row: number, col: number): boolean => {
    return (
      !!selection.activeCell && selection.activeCell.row === row && selection.activeCell.col === col
    );
  };

  const handleCellClick = useCallback(
    (row: number, col: number) => {
      onCellSelect(row, col);
    },
    [onCellSelect]
  );

  const handleCellDoubleClick = useCallback(
    (row: number, col: number) => {
      onCellDoubleClick(row, col);
    },
    [onCellDoubleClick]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!selection.activeCell) return;

      let { row, col } = selection.activeCell;
      const maxRow = activeSheet ? activeSheet.rowCount : 1000;
      const maxCol = activeSheet ? activeSheet.colCount : 100;

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          row = Math.max(0, row - 1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          row = Math.min(maxRow - 1, row + 1);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          col = Math.max(0, col - 1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          col = Math.min(maxCol - 1, col + 1);
          break;
        case 'F2':
          e.preventDefault();
          onCellDoubleClick(row, col);
          break;
      }

      if (e.key.startsWith('Arrow')) {
        onCellSelect(row, col);
      }
    },
    [selection.activeCell, activeSheet, onCellSelect, onCellDoubleClick]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!activeSheet) return null;

  const startRow = Math.floor(scrollTop / CELL_HEIGHT);
  const endRow = Math.min(startRow + VISIBLE_ROWS, activeSheet.rowCount || 1000);
  const startCol = Math.floor(scrollLeft / CELL_WIDTH);
  const endCol = Math.min(startCol + VISIBLE_COLS, activeSheet.colCount || 100);

  return (
    <div ref={gridRef} className="relative h-full w-full overflow-hidden" onScroll={handleScroll}>
      <div
        className="absolute left-0 top-0 h-full w-full overflow-scroll"
        style={{
          width: (activeSheet.colCount || 100) * CELL_WIDTH,
          height: (activeSheet.rowCount || 1000) * CELL_HEIGHT,
        }}
      >
        <div
          className="absolute left-0 top-0 h-full w-full"
          style={{
            width: (activeSheet.colCount || 100) * CELL_WIDTH,
            height: (activeSheet.rowCount || 1000) * CELL_HEIGHT,
          }}
        />
      </div>

      <div className="dm-bg-slate border-subtle absolute left-[50px] right-0 top-0 z-10 border-b">
        <div className="flex h-[30px] items-center">
          <div className={`w-[50px] shrink-0`} />
          {Array.from({ length: endCol - startCol }, (_, i) => startCol + i).map((col) => (
            <div
              key={col}
              className="dm-text-xs dm-text-muted border-subtle/50 flex items-center justify-center border-r font-mono"
              style={{
                width: CELL_WIDTH,
                height: HEADER_HEIGHT,
              }}
            >
              {colLetter(col)}
            </div>
          ))}
        </div>
      </div>

      <div className="dm-bg-slate border-subtle absolute bottom-0 left-0 top-[30px] z-10 border-r">
        <div className="flex h-full flex-col">
          <div className={`border-subtle h-[30px] w-[50px] shrink-0 border-b`} />
          {Array.from({ length: endRow - startRow }, (_, i) => startRow + i).map((row) => (
            <div
              key={row}
              className="dm-text-xs dm-text-muted border-subtle/50 flex items-center justify-center border-b font-mono"
              style={{
                width: ROW_HEADER_WIDTH,
                height: CELL_HEIGHT,
              }}
            >
              {row + 1}
            </div>
          ))}
        </div>
      </div>

      <div className="absolute bottom-0 left-[50px] right-0 top-[30px] z-0 overflow-hidden">
        <div
          className="relative h-full w-full"
          style={{
            width: (endCol - startCol) * CELL_WIDTH,
            height: (endRow - startRow) * CELL_HEIGHT,
          }}
        >
          {selection.selectedRange && (
            <div
              className="border-gold/50 bg-gold/10 pointer-events-none absolute border"
              style={{
                left: (selection.selectedRange.startCol - startCol) * CELL_WIDTH,
                top: (selection.selectedRange.startRow - startRow) * CELL_HEIGHT,
                width:
                  (selection.selectedRange.endCol - selection.selectedRange.startCol + 1) *
                  CELL_WIDTH,
                height:
                  (selection.selectedRange.endRow - selection.selectedRange.startRow + 1) *
                  CELL_HEIGHT,
              }}
            />
          )}

          {selection.activeCell && (
            <div
              className="border-gold pointer-events-none absolute z-20 border-2"
              style={{
                left: (selection.activeCell.col - startCol) * CELL_WIDTH,
                top: (selection.activeCell.row - startRow) * CELL_HEIGHT,
                width: CELL_WIDTH,
                height: CELL_HEIGHT,
                boxShadow: '0 0 0 1px rgba(212, 175, 55, 0.5)',
              }}
            />
          )}

          {Array.from({ length: endRow - startRow }, (_, rIdx) => {
            const row = startRow + rIdx;
            return (
              <div
                key={row}
                className="absolute left-0 right-0"
                style={{
                  top: rIdx * CELL_HEIGHT,
                  height: CELL_HEIGHT,
                  display: 'flex',
                }}
              >
                {Array.from({ length: endCol - startCol }, (_, cIdx) => {
                  const col = startCol + cIdx;
                  const cell = getCell(row, col);
                  const isSel = isCellSelected(row, col);
                  const isAct = isActiveCell(row, col);

                  return (
                    <div
                      key={col}
                      className={
                        'border-subtle/30 flex select-none items-center justify-center overflow-hidden text-ellipsis whitespace-nowrap border text-xs' +
                        (isSel ? ' bg-gold/20' : '') +
                        (isAct ? ' bg-gold/5' : '')
                      }
                      style={{
                        width: CELL_WIDTH,
                        height: CELL_HEIGHT,
                        backgroundColor: cell?.format?.backgroundColor || 'transparent',
                        color: cell?.format?.textColor || '#E5E7EB',
                        fontWeight: cell?.format?.bold ? 'bold' : 'normal',
                        fontStyle: cell?.format?.italic ? 'italic' : 'normal',
                        textDecoration:
                          (cell?.format?.underline ? ' underline' : '') +
                          (cell?.format?.strikethrough ? ' line-through' : ''),
                        textAlign: cell?.format?.horizontalAlign || 'left',
                      }}
                      onClick={() => handleCellClick(row, col)}
                      onDoubleClick={() => handleCellDoubleClick(row, col)}
                      title={cell?.formula ? cell.formula : String(cell?.value ?? '')}
                    >
                      {cell?.formula && !editMode ? (
                        <span className="dm-text-[10px] dm-text-accent-arcane">{cell.formula}</span>
                      ) : cell?.value !== null && cell?.value !== undefined ? (
                        <span className="dm-text-xs">{String(cell.value)}</span>
                      ) : (
                        <span className="dm-text-xs dm-text-muted/50">•</span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

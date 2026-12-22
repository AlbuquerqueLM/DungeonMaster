/* ============================================================================
   DungeonMaster — SheetTabs (Passo 12/50)
   Abas de planilha na parte inferior da grade.
   ============================================================================ */

import { useCallback } from 'react';
import { RpgIcon } from '@shared/components/icons';
import { Button } from '@shared/components/ui';
import type { Sheet } from '../types';

interface SheetTabsProps {
  sheets: Sheet[];
  activeSheetId: string;
  onSheetSelect: (sheetId: string) => void;
  onAddSheet: () => void;
}

export function SheetTabs({ sheets, activeSheetId, onSheetSelect, onAddSheet }: SheetTabsProps) {
  const handleSheetClick = useCallback(
    (sheetId: string) => onSheetSelect(sheetId),
    [onSheetSelect]
  );

  return (
    <div className="dm-bg-elevated dm-border-t border-subtle flex items-center gap-0 overflow-x-auto px-2 py-1">
      {sheets.map((sheet) => {
        const isActive = sheet.id === activeSheetId;
        return (
          <button
            key={sheet.id}
            onClick={() => handleSheetClick(sheet.id)}
            className={[
              'flex items-center gap-2 whitespace-nowrap rounded-t-md border px-3 py-1.5 text-xs transition-colors',
              isActive
                ? 'bg-gold/20 border-gold/50 text-gold border-gold border-b-2'
                : 'dm-text-muted hover:dm-text-primary hover:bg-interactive/50 border-b-2 border-transparent',
            ].join('')}
          >
            {sheet.color && (
              <div className="h-2 w-2 rounded-full" style={{ backgroundColor: sheet.color }} />
            )}
            <span className="truncate">{sheet.name}</span>
          </button>
        );
      })}
      <Button variant="ghost" size="sm" onClick={onAddSheet} className="h-8 w-8 p-0">
        <RpgIcon name="game-icons:plus" size="xs" variant="default" />
      </Button>
    </div>
  );
}

/* ============================================================================
   DungeonMaster — FormulaBar (Passo 12/50)
   Barra de fórmulas (fx) com modo de edição de célula ativa.
   ============================================================================ */

import { useCallback } from 'react';
import { Input } from '@shared/components/ui';
import { Button } from '@shared/components/ui';

interface FormulaBarProps {
  editMode: boolean;
  editValue: string;
  activeCell: { row: number; col: number } | null;
  onEditChange: (value: string) => void;
  onToggleEdit: (editMode: boolean, value?: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export function FormulaBar({
  editMode,
  editValue,
  activeCell,
  onEditChange,
  onToggleEdit,
  onConfirm,
  onCancel,
}: FormulaBarProps) {
  const cellRef = activeCell
    ? `${String.fromCharCode(65 + activeCell.col)}${activeCell.row + 1}`
    : '';

  const handleEditChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onEditChange(e.target.value);
    },
    [onEditChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onConfirm();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    },
    [onConfirm, onCancel]
  );

  return (
    <div className="dm-bg-elevated dm-border-subtle flex items-center gap-2 border-b px-4 py-2">
      <div className="flex items-center gap-1">
        <span className="dm-text-xs dm-text-muted font-mono">fx</span>
        <span className="dm-text-xs dm-font-mono dm-text-muted">{cellRef}</span>
      </div>
      {editMode ? (
        <>
          <Input
            value={editValue}
            onChange={handleEditChange}
            onKeyDown={handleKeyDown}
            className="flex-1 text-xs"
            placeholder="Digite um valor ou fórmula…"
          />
          <Button variant="primary-gold" size="sm" onClick={onConfirm} disabled={!editValue}>
            ✓
          </Button>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            ✕
          </Button>
        </>
      ) : (
        <>
          <span className="dm-text-xs dm-font-mono dm-text-secondary">
            {activeCell ? editValue || '—' : '—'}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onToggleEdit(true, editValue)}
            disabled={!activeCell}
          >
            Editar
          </Button>
        </>
      )}
    </div>
  );
}

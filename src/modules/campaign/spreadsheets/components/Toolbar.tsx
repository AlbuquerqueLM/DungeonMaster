/* ============================================================================
   DungeonMaster — Toolbar (Passo 12/50)
   Barra de ferramentas de formatação de células.
   ============================================================================ */

import { useCallback } from 'react';
import { Button } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import type { SelectionState } from '../types';

interface ToolbarProps {
  selection: SelectionState;
  setCellFormat: (format: Record<string, unknown>) => void;
}

export function Toolbar({ selection, setCellFormat }: ToolbarProps) {
  const hasSelection = !!selection.activeCell;

  const toggleFormat = useCallback(
    (key: string, value: unknown) => {
      setCellFormat({ [key]: value });
    },
    [setCellFormat]
  );

  return (
    <div className="dm-bg-elevated dm-border-subtle flex items-center gap-2 overflow-x-auto border-b px-4 py-2">
      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('bold', true)}
          title="Negrito (Ctrl+B)"
        >
          <span className="font-bold">B</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('italic', true)}
          title="Itálico (Ctrl+I)"
        >
          <span className="italic">I</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('underline', true)}
          title="Sublinhado (Ctrl+U)"
        >
          <span className="underline">U</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('strikethrough', true)}
          title="Tachado"
        >
          <span className="line-through">S</span>
        </Button>
      </div>
      <div className="bg-slate/50 mx-1 h-4 w-px" />
      <div className="flex shrink-0 items-center gap-1">
        <Badge variant="slate" className="dm-text-[10px] px-2">
          Texto
        </Badge>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('textColor', '#DC2626')}
          title="Cor do texto"
        >
          <span className="dm-text-crimson">A</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('backgroundColor', '#D4AF37')}
          title="Preenchimento"
        >
          <span className="dm-accent-gold">■</span>
        </Button>
      </div>
      <div className="bg-slate/50 mx-1 h-4 w-px" />
      <div className="flex shrink-0 items-center gap-1">
        <Badge variant="slate" className="dm-text-[10px] px-2">
          Alinhar
        </Badge>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('horizontalAlign', 'left')}
          title="Esquerda"
        >
          ←
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('horizontalAlign', 'center')}
          title="Centro"
        >
          ↔
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('horizontalAlign', 'right')}
          title="Direita"
        >
          →
        </Button>
      </div>
      <div className="bg-slate/50 mx-1 h-4 w-px" />
      <div className="flex shrink-0 items-center gap-1">
        <Badge variant="slate" className="dm-text-[10px] px-2">
          Número
        </Badge>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('numberFormat', 'number')}
          title="Número"
        >
          123
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('numberFormat', 'currency')}
          title="Moeda"
        >
          PO
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => toggleFormat('numberFormat', 'percent')}
          title="Percentual"
        >
          %
        </Button>
      </div>
      <div className="flex-1" />
      <div className="flex shrink-0 items-center gap-1">
        <Badge variant={hasSelection ? 'emerald' : 'slate'} className="dm-text-[10px]">
          {hasSelection ? 'Célula selecionada' : 'Nenhuma seleção'}
        </Badge>
      </div>
    </div>
  );
}

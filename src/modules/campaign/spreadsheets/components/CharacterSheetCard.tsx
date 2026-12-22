/* ============================================================================
   DungeonMaster — Card de Ficha (Passo 15/50)
   ============================================================================ */

import type { CharacterSheetSummary } from '../types';
import { Badge, Button } from '@shared/components/ui';

export interface CharacterSheetCardProps {
  sheet: CharacterSheetSummary;
  onOpenDetail?: (sheet: CharacterSheetSummary) => void;
  onEdit?: (sheet: CharacterSheetSummary) => void;
  onDelete?: (id: string) => void;
}

export function CharacterSheetCard({
  sheet,
  onOpenDetail,
  onEdit,
  onDelete,
}: CharacterSheetCardProps) {
  const handleCardClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onOpenDetail?.(sheet);
  };

  return (
    <div
      className="dm-bg-slate dm-border-subtle hover:dm-shadow-md group cursor-pointer rounded-xl border p-4 transition-colors"
      onClick={handleCardClick}
    >
      <div className="mb-3 flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div className="dm-border-subtle dm-text-sm flex h-10 w-10 items-center justify-center rounded-full border">
            {sheet.portrait_path ? (
              <img
                src={`dm-media://${sheet.portrait_path}`}
                alt="Retrato"
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <span>{sheet.is_npc ? '👹' : '🧑'}</span>
            )}
          </div>
          <div className="min-w-0">
            <div className="dm-font-display dm-text-sm dm-text-primary truncate">{sheet.name}</div>
            <div className="dm-text-xs dm-text-muted truncate">{sheet.player_name}</div>
          </div>
        </div>
        <Badge variant={sheet.is_npc ? 'crimson' : 'gold'} className="dm-text-xs">
          {sheet.is_npc ? 'NPC' : 'PC'}
        </Badge>
      </div>
      <div className="dm-text-xs dm-text-muted mb-3">
        {sheet.system_type || 'Sistema nao definido'}
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onEdit?.(sheet);
          }}
          leftIcon="✎"
        >
          Editar
        </Button>
        <Button
          variant="danger-crimson"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onDelete?.(sheet.id);
          }}
          leftIcon="🗑️"
        >
          Excluir
        </Button>
      </div>
    </div>
  );
}

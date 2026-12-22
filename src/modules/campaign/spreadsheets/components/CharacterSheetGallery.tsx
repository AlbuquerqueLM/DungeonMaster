/* ============================================================================
   DungeonMaster — Galeria de Fichas (Passo 15/50)
   ============================================================================ */

import type { CharacterSheetSummary } from '../types';
import { Badge, Button, EmptyState } from '@shared/components/ui';
import { CharacterSheetCard } from './CharacterSheetCard';

export interface CharacterSheetGalleryProps {
  sheets: CharacterSheetSummary[];
  isLoading?: boolean;
  error?: string | null;
  onOpenDetail?: (sheet: CharacterSheetSummary) => void;
  onEdit?: (sheet: CharacterSheetSummary) => void;
  onDelete?: (id: string) => void;
  compact?: boolean;
}

export function CharacterSheetGallery({
  sheets,
  isLoading,
  error,
  onOpenDetail,
  onEdit,
  onDelete,
  compact = false,
}: CharacterSheetGalleryProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-10">
        <span className="dm-text-muted dm-text-sm">Carregando fichas...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-10">
        <div className="dm-bg-crimson/10 dm-border-crimson/20 rounded-lg border p-4 text-center">
          <p className="dm-text-sm dm-accent-crimson">{error}</p>
        </div>
      </div>
    );
  }

  if (sheets.length === 0) {
    return (
      <EmptyState
        icon="📄"
        title="Nenhuma ficha"
        description="Nao ha fichas de personagem nesta campanha."
        action={
          <Button variant="primary-gold" size="sm" leftIcon="✚">
            Criar Ficha
          </Button>
        }
      />
    );
  }

  if (compact) {
    return (
      <div className="space-y-2">
        {sheets.map((sheet) => (
          <div
            key={sheet.id}
            className="dm-border-subtle hover:dm-bg-interactive flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors"
            onClick={() => onOpenDetail?.(sheet)}
          >
            <div className="dm-border-subtle dm-text-xs flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border">
              {sheet.portrait_path ? (
                <img
                  src={`dm-media://${sheet.portrait_path}`}
                  alt="Retrato"
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <span>{sheet.is_npc ? '👹' : '🧑'}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="dm-text-sm dm-text-primary truncate">{sheet.name}</div>
              <div className="dm-text-xs dm-text-muted truncate">
                {sheet.player_name} • {sheet.is_npc ? 'NPC' : 'PC'}
              </div>
            </div>
            <Badge variant="slate" className="dm-text-xs">
              {sheet.is_npc ? 'NPC' : 'PC'}
            </Badge>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {sheets.map((sheet) => (
        <CharacterSheetCard
          key={sheet.id}
          sheet={sheet}
          {...(onOpenDetail ? { onOpenDetail } : {})}
          {...(onEdit ? { onEdit } : {})}
          {...(onDelete ? { onDelete } : {})}
        />
      ))}
    </div>
  );
}

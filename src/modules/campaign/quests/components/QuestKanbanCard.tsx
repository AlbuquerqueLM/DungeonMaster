/* ============================================================================
   DungeonMaster — QuestKanbanCard (Passo 13/50)
   Card de missão no Kanban com dnd-kit (arrastável), indicadores de
   prioridade, dificuldade, progresso de objetivos e meta-dados.
   ============================================================================ */

import { useCallback } from 'react';
import { CSS } from '@dnd-kit/utilities';
import { RpgIcon } from '@shared/components/icons';
import { Badge } from '@shared/components/ui';
import { Button } from '@shared/components/ui';
import type { Quest } from '../types';

const DIFFICULTY_ICONS: Record<string, string> = {
  TRIVIAL: 'game-icons:dice-d4',
  EASY: 'game-icons:dice-d6',
  MODERATE: 'game-icons:dice-d8',
  HARD: 'game-icons:dice-d10',
  DEADLY: 'game-icons:dice-d20',
};

interface QuestKanbanCardProps {
  quest: Quest;
  onQuestClick: (questId: string) => void;
  onQuestUpdate: (questId: string, updates: Partial<Quest>) => void;
  attributes: { x: number; y: number };
  listeners: Record<string, unknown>;
  transition: React.CSSProperties;
  isDragging: boolean;
}

export function QuestKanbanCard({
  quest,
  onQuestClick,
  onQuestUpdate,
  attributes,
  listeners,
  transition,
  isDragging,
}: QuestKanbanCardProps) {
  const {
    priority,
    difficulty,
    objectives_completed,
    objectives_total,
    icon_name,
    faction_or_patron,
  } = quest;

  const progress =
    objectives_total > 0 ? Math.round((objectives_completed / objectives_total) * 100) : 0;

  const priorityConfig: Record<string, { label: string; color: string }> = {
    LOW: { label: 'Baixa', color: '#10B981' },
    MEDIUM: { label: 'Média', color: '#6366F1' },
    HIGH: { label: 'Alta', color: '#F59E0B' },
    URGENT: { label: 'Crítica', color: '#DC2626' },
  };

  const handleTitleClick = useCallback(() => {
    onQuestClick(quest.id);
  }, [quest.id, onQuestClick]);

  const handleToggleComplete = useCallback(() => {
    const newTotal = objectives_total === 0 ? 1 : objectives_total;
    const newCompleted =
      objectives_completed >= newTotal ? objectives_completed - 1 : objectives_completed + 1;
    onQuestUpdate(quest.id, {
      objectives_completed: newCompleted,
      objectives_total: newTotal,
    });
  }, [quest.id, objectives_completed, objectives_total, onQuestUpdate]);

  const transform = CSS.Translate.toString({
    x: attributes?.x ?? 0,
    y: attributes?.y ?? 0,
    scaleX: 1,
    scaleY: 1,
  });

  const style = {
    transform,
    ...transition,
    opacity: isDragging ? 0.5 : 1,
    borderColor: priorityConfig[priority]?.color || '#6B7280',
  };

  const icon = icon_name ?? 'game-icons:quest-flag';

  return (
    <div
      {...listeners}
      style={style}
      className="dm-bg-slate dm-border-subtle group mb-2 cursor-pointer rounded-lg border p-3 transition-all"
      onClick={handleTitleClick}
    >
      <div className="mb-1 flex items-start justify-between">
        <div className="flex items-center gap-2">
          <RpgIcon name={icon} size="xs" variant="default" />
          <span className="dm-font-ui dm-text-sm dm-text-primary flex-1 truncate font-medium">
            {quest.title}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="p-1"
          onClick={(e) => {
            e.stopPropagation();
            handleToggleComplete();
          }}
          title="Alternar progresso"
        >
          {objectives_total > 0 ? `${objectives_completed}/${objectives_total}` : '•'}
        </Button>
      </div>

      <div className="bg-slate/50 mb-2 h-1.5 w-full overflow-hidden rounded-full">
        <div
          className="bg-gold/50 h-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="mb-2 flex justify-between text-[10px]">
        <span className="dm-text-muted">Objetivos {progress}%</span>
        <Badge
          variant={priority === 'URGENT' ? 'crimson' : 'slate'}
          className="dm-text-[10px] px-2 py-0.5"
        >
          {priorityConfig[priority]?.label}
        </Badge>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <RpgIcon
            name={DIFFICULTY_ICONS[difficulty] ?? 'game-icons:dice-d6'}
            size="xs"
            className="dm-text-muted"
            variant="default"
          />
          <span className="dm-text-[10px] dm-text-muted font-mono">
            {difficulty.charAt(0) + difficulty.slice(1).toLowerCase()}
          </span>
        </div>
        {faction_or_patron && (
          <div className="flex items-center gap-1">
            <RpgIcon
              name="game-icons:users"
              size="xs"
              className="dm-text-muted"
              variant="default"
            />
            <span className="dm-text-[10px] dm-text-muted max-w-[80px] truncate">
              {faction_or_patron}
            </span>
          </div>
        )}
      </div>

      {isDragging && (
        <div className="bg-gold/20 border-gold text-gold absolute right-1 top-1 rounded border px-1 text-[10px]">
          ↔
        </div>
      )}
    </div>
  );
}

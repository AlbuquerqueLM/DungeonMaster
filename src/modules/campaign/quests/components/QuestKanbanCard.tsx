/* ============================================================================
   DungeonMaster — QuestKanbanCard (Passo 13/50)
   Card de missão no Kanban com dnd-kit (arrastável), indicadores de
   prioridade, dificuldade, progresso de objetivos e meta-dados.
   ============================================================================ */

import { useCallback } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { RpgIcon } from '@shared/components/icons';
import { Badge } from '@shared/components/ui';
import { Button } from '@shared/components/ui';
import type { Quest, QuestStatus } from '../types';

interface QuestKanbanCardProps {
  quest: Quest;
  status: QuestStatus;
  onQuestClick: (quest: Quest) => void;
  onQuestUpdate: (questId: string, updates: Partial<Quest>) => void;
  attributes: any;
  listeners: any;
  setNodeStyle: (style: any) => void;
  transition: any;
  isDragging: boolean;
}

const DIFFICULTY_ICONS: Record<string, string> = {
  TRIVIAL: 'game-icons:dice-d4',
  EASY: 'game-icons:dice-d6',
  MODERATE: 'game-icons:dice-d8',
  HARD: 'game-icons:dice-d10',
  DEADLY: 'game-icons:dice-d20',
};

export function QuestKanbanCard({
  quest,
  status,
  onQuestClick,
  onQuestUpdate,
  attributes,
  listeners,
  setNodeStyle,
  transition,
  isDragging,
}: QuestKanbanCardProps) {
  const { priority, difficulty, objectives_completed, objectives_total, icon_name, faction_or_patron } = quest;

  const progress = objectives_total > 0
    ? Math.round((objectives_completed / objectives_total) * 100)
    : 0;

  const priorityConfig: Record<string, { label: string; color: string }> = {
    LOW: { label: 'Baixa', color: '#10B981' },
    MEDIUM: { label: 'Média', color: '#6366F1' },
    HIGH: { label: 'Alta', color: '#F59E0B' },
    URGENT: { label: 'Crítica', color: '#DC2626' },
  };

  const handleTitleClick = useCallback(() => {
    onQuestClick(quest);
  }, [quest, onQuestClick]);

  const handleToggleComplete = useCallback(() => {
    const newTotal = objectives_total === 0 ? 1 : objectives_total;
    const newCompleted = objectives_completed >= newTotal ? objectives_completed - 1 : objectives_completed + 1;
    onQuestUpdate(quest.id, {
      objectives_completed: newCompleted,
      objectives_total: newTotal,
    });
  }, [quest.id, objectives_completed, objectives_total, onQuestUpdate]);

  const style = {
    ...CSS.Translate.toString(attributes ? { x: attributes.x, y: attributes.y } : { x: 0, y: 0 }),
    ...transition,
    opacity: isDragging ? 0.5 : 1,
    borderColor: priorityConfig[priority]?.color || '#6B7280',
  };

  return (
    <div
      {...listeners}
      {...attributes}
      style={style}
      className="dm-bg-slate dm-border-subtle rounded-lg border p-3 mb-2 transition-all cursor-pointer group"
      onClick={handleTitleClick}
    >
      {/* Cabeçalho do card */}
      <div className="flex items-start justify-between mb-1">
        <div className="flex items-center gap-2">
          {icon_name ? (
            <RpgIcon name={icon_name} size="xs" variant="default" />
          ) : (
            <RpgIcon name="game-icons:quest-flag" size="xs" variant="default" />
          )}
          <span className="dm-font-ui dm-text-sm dm-text-primary font-medium truncate flex-1">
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

      {/* Barra de progresso de objetivos */}
      <div className="w-full bg-slate/50 rounded-full h-1.5 mb-2 overflow-hidden">
        <div
          className="bg-gold/50 h-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between text-[10px] mb-2">
        <span className="dm-text-muted">
          Objetivos {progress}%
        </span>
        <Badge variant={priority === 'URGENT' ? 'crimson' : 'slate'} className="dm-text-[10px] px-2 py-0.5">
          {priorityConfig[priority]?.label}
        </Badge>
      </div>

      {/* Rodapé: dificuldade + facção */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <RpgIcon
            name={DIFFICULTY_ICONS[difficulty]}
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
            <RpgIcon name="game-icons:users" size="xs" className="dm-text-muted" variant="default" />
            <span className="dm-text-[10px] dm-text-muted truncate max-w-[80px]">
              {faction_or_patron}
            </span>
          </div>
        )}
      </div>

      {/* Indicador de arrasto */}
      {isDragging && (
        <div className="absolute top-1 right-1 bg-gold/20 border border-gold rounded text-[10px] text-gold px-1">
          ↔
        </div>
      )}
    </div>
  );
}

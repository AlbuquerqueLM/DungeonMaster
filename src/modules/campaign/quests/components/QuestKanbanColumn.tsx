/* ============================================================================
   DungeonMaster — QuestKanbanColumn (Passo 13/50)
   Coluna do Kanban com header colapsável e lista de cards arrastáveis (dnd-kit).
   ============================================================================ */

import { useCallback, useMemo } from 'react';
import { DndContext } from '@dnd-kit/core';
import { PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, useSortableLayout } from '@dnd-kit/sortable';
import { arrayMove } from '@dnd-kit/sortable';
import { RpgIcon } from '@shared/components/icons';
import { Button } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import type { Quest, QuestStatus } from '../types';
import { QuestKanbanCard } from './QuestKanbanCard';
import { QUEST_STATUSES } from '../types';

interface QuestKanbanColumnProps {
  status: QuestStatus;
  quests: Quest[];
  onQuestClick: (quest: Quest) => void;
  onQuestUpdate: (questId: string, updates: Partial<Quest>) => void;
  onReorder: (questId: string, targetStatus: QuestStatus, newSortOrder: number) => void;
}

export function QuestKanbanColumn({
  status,
  quests,
  onQuestClick,
  onQuestUpdate,
  onReorder,
}: QuestKanbanColumnProps) {
  const sensors = useSensors(useSensor(PointerSensor));

  const config = QUEST_STATUSES.find((c) => c.id === status);
  const totalInStatus = quests.filter((q) => q.status === status).length;

  // Ordena por sort_order
  const sortedQuests = useMemo(
    () => [...quests].sort((a, b) => a.sort_order - b.sort_order),
    [quests]
  );

  const handleDragStart = useCallback(
    (event: any) => {
      // Ativo via dnd-kit
    },
    []
  );

  const handleDragEnd = useCallback(
    (event: any) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const activeIndex = sortedQuests.findIndex((q) => q.id === active.id);
      const overIndex = sortedQuests.findIndex((q) => q.id === over.id);

      if (activeIndex < 0 || overIndex < 0) return;

      const newSortOrder = overIndex * 10000;
      onReorder(active.id, status, newSortOrder);
    },
    [status, sortedQuests, onReorder]
  );

  return (
    <div className="flex flex-col w-80 min-w-[260px]">
      {/* Cabeçalho da coluna */}
      <div className="dm-bg-elevated dm-border-subtle border rounded-lg p-2.5 mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <RpgIcon name={config?.icon ?? 'game-icons:quest-flag'} size="sm" variant="default" />
          <span className="dm-font-display dm-text-sm dm-text-primary font-bold truncate max-w-[200px]">
            {config?.label ?? status}
          </span>
        </div>
        <Badge variant="slate" className="dm-text-[10px] px-2">
          {totalInStatus}
        </Badge>
      </div>

      {/* Container de arrasto */}
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <SortableContext
          items={sortedQuests.map((q) => q.id)}
          strategy={useSortableLayout({ orientation: 'vertical' })}
        >
          <div className="dm-bg-obsidian/30 rounded-lg p-1 min-h-[300px] flex flex-col gap-1">
            {sortedQuests.map((quest) => (
              <QuestKanbanCard
                key={quest.id}
                quest={quest}
                status={status}
                onQuestClick={onQuestClick}
                onQuestUpdate={onQuestUpdate}
                attributes={{ x: 0, y: 0 }}
                listeners={{}}
                setNodeStyle={() => {}}
                transition={{}}
                isDragging={false}
              />
            ))}
            {sortedQuests.length === 0 && (
              <div className="dm-text-xs dm-text-muted/50 text-center py-8 text-italic">
                Vazio
              </div>
            )}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}

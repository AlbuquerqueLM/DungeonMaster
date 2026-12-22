/* ============================================================================
   DungeonMaster — QuestKanbanBoard (Passo 13/50)
   Board Kanban multi-colunas com dnd-kit para drag-and-drop de missões.
   ============================================================================ */

import { useCallback, useMemo } from 'react';
import { DndContext } from '@dnd-kit/core';
import { PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { KeyboardSensor } from '@dnd-kit/core';
import { SVGHorizontalSortingTransition } from '@dnd-kit/sortable';
import type { Quest, QuestStatus } from '../types';
import { DEFAULT_COLUMN_ORDER, QUEST_STATUSES } from '../types';
import { QuestKanbanColumn } from './QuestKanbanColumn';

interface QuestKanbanBoardProps {
  quests: Quest[];
  onQuestClick: (quest: Quest) => void;
  onQuestUpdate: (questId: string, updates: Partial<Quest>) => void;
  onReorder: (questId: string, targetStatus: QuestStatus, newSortOrder: number) => void;
}

export function QuestKanbanBoard({
  quests,
  onQuestClick,
 onQuestUpdate,
  onReorder,
}: QuestKanbanBoardProps) {
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor));

  const questsByStatus = useMemo(
    () =>
      DEFAULT_COLUMN_ORDER.reduce<Record<QuestStatus, Quest[]>>(
        (acc, status) => {
          acc[status] = quests.filter((q) => q.status === status).sort((a, b) => a.sort_order - b.sort_order);
          return acc;
        },
        { BACKLOG: [], ACTIVE: [], IN_PROGRESS: [], COMPLETED: [], FAILED: [], ARCHIVED: [] }
      ),
    [quests]
  );

  const handleReorder = useCallback(
    (questId: string, targetStatus: QuestStatus, newSortOrder: number) => {
      onReorder(questId, targetStatus, newSortOrder);
    },
    [onReorder]
  );

  return (
    <DndContext sensors={sensors} collisionDistance={5}>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {DEFAULT_COLUMN_ORDER.map((status) => {
          const config = QUEST_STATUSES.find((c) => c.id === status);
          return (
            <QuestKanbanColumn
              key={status}
              status={status}
              quests={questsByStatus[status]}
              onQuestClick={onQuestClick}
              onQuestUpdate={onQuestUpdate}
              onReorder={handleReorder}
            />
          );
        })}
      </div>
      {/* Inserção do transition do dnd-kit para animação de ordenação */}
      <SVGHorizontalSortingTransition />
    </DndContext>
  );
}

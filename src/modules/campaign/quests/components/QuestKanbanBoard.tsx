/* ============================================================================
   DungeonMaster — QuestKanbanBoard (Passo 13/50)
   Board Kanban multi-colunas com dnd-kit para drag-and-drop de missões.
   ============================================================================ */

import { useMemo } from 'react';
import { DndContext } from '@dnd-kit/core';
import { PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { KeyboardSensor } from '@dnd-kit/core';
import type { Quest, QuestStatus } from '../types';
import { DEFAULT_COLUMN_ORDER } from '../types';
import { QuestKanbanColumn } from './QuestKanbanColumn';

interface QuestKanbanBoardProps {
  quests: Quest[];
  onQuestClick: (questId: string) => void;
  onQuestUpdate: (questId: string, updates: Partial<Quest>) => void;
}

export function QuestKanbanBoard({ quests, onQuestClick, onQuestUpdate }: QuestKanbanBoardProps) {
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor));

  const questsByStatus = useMemo(
    () =>
      DEFAULT_COLUMN_ORDER.reduce<Record<QuestStatus, Quest[]>>(
        (acc, status) => {
          acc[status] = quests
            .filter((q) => q.status === status)
            .sort((a, b) => a.sort_order - b.sort_order);
          return acc;
        },
        { BACKLOG: [], ACTIVE: [], IN_PROGRESS: [], COMPLETED: [], FAILED: [], ARCHIVED: [] }
      ),
    [quests]
  );

  return (
    <DndContext sensors={sensors}>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {DEFAULT_COLUMN_ORDER.map((status) => {
          return (
            <QuestKanbanColumn
              key={status}
              status={status}
              quests={questsByStatus[status]}
              onQuestClick={onQuestClick}
              onQuestUpdate={onQuestUpdate}
            />
          );
        })}
      </div>
    </DndContext>
  );
}

/* ============================================================================
   DungeonMaster — QuestKanbanColumn (Passo 13/50)
   Coluna do Kanban com header colapsável e lista de cards.
   ============================================================================ */

import { useMemo } from 'react';
import { RpgIcon } from '@shared/components/icons';
import { Badge } from '@shared/components/ui';
import type { Quest, QuestStatus } from '../types';
import { QuestKanbanCard } from './QuestKanbanCard';
import { QUEST_STATUSES } from '../types';

interface QuestKanbanColumnProps {
  status: QuestStatus;
  quests: Quest[];
  onQuestClick: (questId: string) => void;
  onQuestUpdate: (questId: string, updates: Partial<Quest>) => void;
}

export function QuestKanbanColumn({
  status,
  quests,
  onQuestClick,
  onQuestUpdate,
}: QuestKanbanColumnProps) {
  const config = QUEST_STATUSES.find((c) => c.id === status);
  const totalInStatus = quests.filter((q) => q.status === status).length;

  const sortedQuests = useMemo(
    () => [...quests].sort((a, b) => a.sort_order - b.sort_order),
    [quests]
  );

  const emptyAttributes = { x: 0, y: 0, scaleX: 1, scaleY: 1 };

  return (
    <div className="flex w-80 min-w-[260px] flex-col">
      <div className="dm-bg-elevated dm-border-subtle mb-2 flex items-center justify-between rounded-lg border p-2.5">
        <div className="flex items-center gap-2">
          <RpgIcon name={config?.icon ?? 'game-icons:quest-flag'} size="sm" variant="default" />
          <span className="dm-font-display dm-text-sm dm-text-primary max-w-[200px] truncate font-bold">
            {config?.label ?? status}
          </span>
        </div>
        <Badge variant="slate" className="dm-text-[10px] px-2">
          {totalInStatus}
        </Badge>
      </div>

      <div className="dm-bg-obsidian/30 flex min-h-[300px] flex-col gap-1 rounded-lg p-1">
        {sortedQuests.map((quest) => (
          <QuestKanbanCard
            key={quest.id}
            quest={quest}
            onQuestClick={onQuestClick}
            onQuestUpdate={onQuestUpdate}
            attributes={emptyAttributes}
            listeners={{}}
            transition={{}}
            isDragging={false}
          />
        ))}
        {sortedQuests.length === 0 && (
          <div className="dm-text-xs dm-text-muted/50 text-italic py-8 text-center">Vazio</div>
        )}
      </div>
    </div>
  );
}

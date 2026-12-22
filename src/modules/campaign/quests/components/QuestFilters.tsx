/* ============================================================================
   DungeonMaster — QuestFilters (Passo 13/50)
   Barra de filtros táticos: busca por título, prioridade, dificuldade,
   mostrar/ocultar arquivadas e alternador de visualização (kanban/lista).
   ============================================================================ */

import { useCallback } from 'react';
import { Input } from '@shared/components/ui';
import { Button } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import type {
  QuestDifficulty,
  QuestFiltersState,
  QuestPriority,
  QuestStatus,
  QuestViewMode,
} from '../types';
import { QUEST_STATUSES, QUEST_PRIORITIES, QUEST_DIFFICULTIES } from '../types';

interface QuestFiltersProps {
  filters: QuestFiltersState;
  totalQuests: number;
  onQueryChange: (query: string) => void;
  onToggleStatus: (status: QuestStatus) => void;
  onTogglePriority: (priority: QuestPriority) => void;
  onToggleDifficulty: (difficulty: QuestDifficulty) => void;
  onToggleIncludeArchived: () => void;
  onSetViewMode: (viewMode: QuestViewMode) => void;
  onClearFilters: () => void;
}

export function QuestFilters({
  filters,
  totalQuests,
  onQueryChange,
  onToggleStatus,
  onTogglePriority,
  onToggleDifficulty,
  onToggleIncludeArchived,
  onSetViewMode,
  onClearFilters,
}: QuestFiltersProps) {
  const activeFiltersCount =
    filters.status.length +
    filters.priority.length +
    filters.difficulty.length +
    (filters.query.length > 0 ? 1 : 0) +
    (filters.includeArchived ? 1 : 0);

  const isStatusActive = (status: QuestStatus) => filters.status.includes(status);
  const isPriorityActive = (priority: QuestPriority) => filters.priority.includes(priority);
  const isDifficultyActive = (difficulty: QuestDifficulty) =>
    filters.difficulty.includes(difficulty);

  const handleViewModeChange = useCallback(
    (mode: QuestViewMode) => onSetViewMode(mode),
    [onSetViewMode]
  );

  return (
    <div className="dm-bg-elevated dm-border-subtle flex flex-col gap-2 border-b px-4 py-3 md:flex-row md:items-center md:justify-between">
      {/* Busca */}
      <div className="flex w-full flex-1 items-center gap-2 md:w-auto md:max-w-md md:flex-1">
        <RpgIcon name="lucide:search" size="xs" className="dm-text-muted" />
        <Input
          value={filters.query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Buscar missão por título…"
          className="w-full pl-8 text-xs md:w-full"
        />
      </div>

      {/* Filtros de status (pílulas) */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {QUEST_STATUSES.map((s) => {
          const isActive = isStatusActive(s.id);
          return (
            <button
              key={s.id}
              onClick={() => onToggleStatus(s.id)}
              className={[
                'flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1 text-xs transition-colors',
                isActive
                  ? 'bg-gold/20 border-gold/50 text-gold'
                  : 'dm-text-muted hover:dm-text-primary hover:bg-interactive/50 border-transparent',
              ].join('')}
            >
              <RpgIcon name={s.icon} size="xs" variant="default" />
              <span className="truncate">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filtros de prioridade e dificuldade */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {QUEST_PRIORITIES.map((p) => {
          const isActive = isPriorityActive(p.id);
          return (
            <button
              key={p.id}
              onClick={() => onTogglePriority(p.id)}
              className={[
                'dm-text-xs dm-font-mono whitespace-nowrap rounded-full border px-2 py-0.5 transition-colors',
                isActive
                  ? `border-${p.color === '#10B981' ? 'emerald' : p.color === '#6366F1' ? 'indigo' : p.color === '#F59E0B' ? 'amber' : 'rose'}-500 text-${p.color === '#10B981' ? 'emerald' : p.color === '#6366F1' ? 'indigo' : p.color === '#F59E0B' ? 'amber' : 'rose'}-600 bg-${p.color === '#10B981' ? 'emerald' : p.color === '#6366F1' ? 'indigo' : p.color === '#F59E0B' ? 'amber' : 'rose'}-50/20`
                  : 'dm-text-muted hover:dm-text-primary hover:bg-interactive/50 border-transparent',
              ].join('')}
            >
              {p.label}
            </button>
          );
        })}
        {QUEST_DIFFICULTIES.map((d) => {
          const isActive = isDifficultyActive(d.id);
          return (
            <button
              key={d.id}
              onClick={() => onToggleDifficulty(d.id)}
              className={[
                'dm-text-xs dm-font-mono whitespace-nowrap rounded-full border px-2 py-0.5 transition-colors',
                isActive
                  ? 'border-arcane text-arcane-600 bg-arcane-50/20'
                  : 'dm-text-muted hover:dm-text-primary hover:bg-interactive/50 border-transparent',
              ].join('')}
            >
              {d.label}
            </button>
          );
        })}
      </div>

      {/* Ações à direita */}
      <div className="flex w-full items-center justify-end gap-2 md:w-auto md:justify-end">
        <Button variant="ghost" size="sm" onClick={onToggleIncludeArchived} className="text-xs">
          {filters.includeArchived ? 'Ocultar Arquivadas' : 'Mostrar Arquivadas'}
        </Button>
        <div className="dm-text-muted flex items-center gap-1 text-[10px]">
          <span>{totalQuests}</span>
          <span>missões</span>
        </div>
        <Button
          variant={filters.viewMode === 'kanban' ? 'primary-gold' : 'ghost'}
          size="sm"
          onClick={() => handleViewModeChange('kanban')}
          className="text-xs"
          title="Quadro Kanban"
        >
          <RpgIcon name="game-icons:kanban" size="xs" variant="default" />
        </Button>
        <Button
          variant={filters.viewMode === 'list' ? 'primary-gold' : 'ghost'}
          size="sm"
          onClick={() => handleViewModeChange('list')}
          className="text-xs"
          title="Lista Compacta"
        >
          <RpgIcon name="game-icons:list" size="xs" variant="default" />
        </Button>
        {activeFiltersCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onClearFilters} className="text-xs">
            Limpar filtros
          </Button>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   DungeonMaster — InitiativeTrackerDock (Passo 27/50)
   Rastreador de iniciativa e fila visual de ações para a Batalha Atual.
   Suporta dois modos: barra horizontal superior e painel lateral compacto.
   ============================================================================ */

import { useMemo, useState } from 'react';
import { DndContext, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext } from '@dnd-kit/sortable';
import { Button, Input, Badge, Card, EmptyState } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type {
  Combatant,
  InitiativeQueueEntryDto,
  CombatTurnState,
  InitiativeMode,
  TurnActionState,
} from '../types';

type DockMode = 'horizontal' | 'side';

interface InitiativeTrackerDockProps {
  mode: DockMode;
  combatants: Combatant[];
  initiativeQueue: InitiativeQueueEntryDto[];
  combatTurnState: CombatTurnState | null;
  initiativeMode: InitiativeMode | null;
  onRollInitiative: (mode: InitiativeMode) => void;
  onAdvanceTurn: () => void;
  onPreviousTurn: () => void;
  onSetInitiative: (combatantId: string, value: number) => void;
  onSetTurnActionState: (combatantId: string, state: TurnActionState) => void;
  onReorder: (ids: string[]) => void;
  className?: string;
}

const INITIATIVE_MODE_OPTIONS: Array<{ value: InitiativeMode; label: string }> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'NPCS_ONLY', label: 'Apenas NPCs' },
  { value: 'RESET', label: 'Resetar' },
];

const TURN_ACTION_OPTIONS: Array<{ value: TurnActionState; label: string }> = [
  { value: 'NORMAL', label: 'Normal' },
  { value: 'DELAYED', label: 'Atrasado' },
  { value: 'READY_ACTION', label: 'Ação Preparada' },
  { value: 'DEFEATED', label: 'Derrotado' },
];

const FACTION_COLORS: Record<string, string> = {
  PARTY: '#D4AF37',
  ALLY: '#4A90E2',
  ENEMY: '#DC2626',
  NEUTRAL: '#D97706',
};

const TURN_ACTION_COLORS: Record<TurnActionState, string> = {
  NORMAL: '#D4AF37',
  DELAYED: '#D97706',
  READY_ACTION: '#4A90E2',
  DEFEATED: '#DC2626',
};

/* --------------------------------------------------------------------------  
   IniciativeQueueItem — linha individual da fila de iniciativa
   -------------------------------------------------------------------------- */

interface InitiativeQueueItemProps {
  entry: InitiativeQueueEntryDto;
  index: number;
  isActive: boolean;
  factionColor: string;
  onEditInitiative: (id: string, value: number) => void;
  onSetTurnActionState: (id: string, state: TurnActionState) => void;
}

function InitiativeQueueItem({
  entry,
  index,
  isActive,
  factionColor,
  onEditInitiative,
  onSetTurnActionState,
}: InitiativeQueueItemProps) {
  const [editingInitiative, setEditingInitiative] = useState(false);
  const [initiativeValue, setInitiativeValue] = useState(entry.initiative);

  const handleSaveInitiative = () => {
    if (initiativeValue !== entry.initiative) {
      onEditInitiative(entry.combatant_id, initiativeValue);
    }
    setEditingInitiative(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveInitiative();
    } else if (e.key === 'Escape') {
      setInitiativeValue(entry.initiative);
      setEditingInitiative(false);
    }
  };

  const stateColor = TURN_ACTION_COLORS[entry.turn_action_state];

  return (
    <div
      className={`dm-bg-elevated dm-border-subtle flex flex-col gap-2 rounded border p-3 ${isActive ? 'dm-border-gold ring-gold/50 shadow-lg ring-2' : 'dm-border-subtle'} ${entry.is_defeated ? 'opacity-50 grayscale' : ''} `}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="slate" className="text-[10px]">
            #{index + 1}
          </Badge>
          <div className="h-2 w-2 rounded-full" style={{ backgroundColor: factionColor }} />
          <span className={`text-sm font-semibold ${isActive ? 'text-gold' : 'text-dm-primary'}`}>
            {entry.name}
          </span>
        </div>
        <Badge
          variant="slate"
          className={`text-[10px] ${isActive ? 'bg-gold/20 text-gold border-gold' : ''} ${stateColor === '#D4AF37' ? 'text-gold border-gold' : stateColor === '#D97706' ? 'border-amber-600 text-amber-600' : stateColor === '#4A90E2' ? 'border-blue-600 text-blue-600' : 'border-red-600 text-red-600'}`}
        >
          {TURN_ACTION_OPTIONS.find((o) => o.value === entry.turn_action_state)?.label ??
            entry.turn_action_state}
        </Badge>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-dm-muted">Iniciativa</span>
          {editingInitiative ? (
            <Input
              type="number"
              value={initiativeValue}
              onChange={(e) => setInitiativeValue(parseInt(e.target.value) || 0)}
              onKeyDown={handleKeyDown}
              onBlur={handleSaveInitiative}
              autoFocus
              className="w-16 text-center text-xs"
            />
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setInitiativeValue(entry.initiative);
                setEditingInitiative(true);
              }}
              className="p-1 text-xs"
            >
              {entry.initiative}
            </Button>
          )}
        </div>

        <select
          value={entry.turn_action_state}
          onChange={(e) =>
            onSetTurnActionState(entry.combatant_id, e.target.value as TurnActionState)
          }
          className="dm-bg-interactive dm-text-primary dm-font-ui dm-border focus:dm-border-gold focus:ring-gold/20 bg-right-2.5 center w-32 appearance-none rounded-md bg-no-repeat px-2 py-1 text-xs transition-colors focus:outline-none focus:ring-1"
        >
          {TURN_ACTION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {isActive && (
        <div className="mt-1 flex items-center gap-1">
          <RpgIcon name="game-icons:crossed-swords" size={12} className="text-gold animate-pulse" />
          <span className="text-gold text-xs font-medium">VEZ DE AGIR</span>
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------  
   InitiativeTrackerDock — componente principal
   -------------------------------------------------------------------------- */

export function InitiativeTrackerDock({
  mode,
  combatants,
  initiativeQueue,
  combatTurnState,
  initiativeMode,
  onRollInitiative,
  onAdvanceTurn,
  onPreviousTurn,
  onSetInitiative,
  onSetTurnActionState,
  onReorder,
  className,
}: InitiativeTrackerDockProps) {
  const [rollMode, setRollMode] = useState<InitiativeMode>('ALL');
  const sensors = useSensors(useSensor(PointerSensor));

  const combatantMap = useMemo(() => new Map(combatants.map((c) => [c.id, c])), [combatants]);

  const activeTurnIndex = combatTurnState?.current_turn_index ?? null;
  const currentRound = combatTurnState?.current_round ?? 1;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const oldIndex = initiativeQueue.findIndex((e) => e.combatant_id === active.id);
    const newIndex = initiativeQueue.findIndex((e) => e.combatant_id === over.id);

    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

    const reordered = arrayMove(initiativeQueue, oldIndex, newIndex);
    onReorder(reordered.map((e) => e.combatant_id));
  };

  const handleRollInitiative = () => {
    onRollInitiative(rollMode);
  };

  return (
    <div
      className={[
        'dm-bg-obsidian dm-border-subtle flex flex-col rounded-lg border',
        mode === 'side' ? 'h-full w-80' : 'w-full',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      {/* Cabeçalho de controle de combate */}
      <div className="dm-border-subtle flex flex-col gap-2 border-b p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RpgIcon name="game-icons:stopwatch" size={20} className="text-dm-muted" />
            <span className="text-dm-primary text-lg font-semibold">Rodada {currentRound}</span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={rollMode}
              onChange={(e) => setRollMode(e.target.value as InitiativeMode)}
              className="dm-bg-interactive dm-text-primary dm-font-ui dm-border focus:dm-border-gold focus:ring-gold/20 bg-right-2.5 center w-32 appearance-none rounded-md bg-no-repeat px-2 py-1 text-xs transition-colors focus:outline-none focus:ring-1"
            >
              {INITIATIVE_MODE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <Button
              variant="primary-gold"
              size="sm"
              onClick={handleRollInitiative}
              className="flex items-center gap-1"
            >
              <RpgIcon name="game-icons:dice" size={14} />
              {initiativeMode ? 'Relançar' : 'Rolar'} Iniciativa
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={onPreviousTurn}
              disabled={!initiativeQueue.length}
              className="flex items-center gap-1"
            >
              <RpgIcon name="game-icons:arrow-left" size={14} />
              Anterior
            </Button>
            <Button
              variant="primary-gold"
              size="sm"
              onClick={onAdvanceTurn}
              disabled={!initiativeQueue.length}
              className="flex items-center gap-1"
            >
              Próximo Turno
              <RpgIcon name="game-icons:arrow-right" size={14} />
            </Button>
          </div>
          {initiativeMode && (
            <span className="text-xs text-dm-muted">
              Modo:{' '}
              {INITIATIVE_MODE_OPTIONS.find((o) => o.value === initiativeMode)?.label ??
                initiativeMode}
            </span>
          )}
        </div>

        {combatTurnState && activeTurnIndex !== null && initiativeQueue.length > 0 && (
          <div className="mt-1 flex items-center gap-2">
            <span className="text-xs text-dm-muted">Turno ativo:</span>
            <span
              className={`text-sm font-bold ${initiativeQueue[activeTurnIndex]?.is_defeated ? 'text-red-500' : 'text-gold'}`}
            >
              {initiativeQueue[activeTurnIndex]?.name ?? '—'}
            </span>
            {initiativeQueue[activeTurnIndex]?.is_defeated && (
              <Badge variant="crimson" className="text-[10px]">
                Derrotado
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Fila de iniciativa */}
      <div className="flex-1 overflow-auto p-2">
        {initiativeQueue.length === 0 ? (
          <EmptyState
            icon="game-icons:crossed-swords"
            title="Sem combatentes na fila"
            description="Adicione combatentes à batalha ativa ou role a iniciativa para começar."
          />
        ) : mode === 'horizontal' ? (
          <div className="flex gap-2 overflow-x-auto pb-2">
            <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
              <SortableContext items={initiativeQueue.map((e) => e.combatant_id)}>
                {initiativeQueue.map((entry, index) => {
                  const combatant = combatantMap.get(entry.combatant_id);
                  const isActive = index === activeTurnIndex;
                  const factionColor = combatant
                    ? (FACTION_COLORS[combatant.faction] ?? '#6B7280')
                    : '#6B7280';

                  return (
                    <Card key={entry.combatant_id} className="w-48 shrink-0">
                      <InitiativeQueueItem
                        entry={entry}
                        index={index}
                        isActive={isActive}
                        factionColor={factionColor}
                        onEditInitiative={onSetInitiative}
                        onSetTurnActionState={onSetTurnActionState}
                      />
                    </Card>
                  );
                })}
              </SortableContext>
            </DndContext>
          </div>
        ) : (
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            <SortableContext items={initiativeQueue.map((e) => e.combatant_id)}>
              {initiativeQueue.map((entry, index) => {
                const combatant = combatantMap.get(entry.combatant_id);
                const isActive = index === activeTurnIndex;
                const factionColor = combatant
                  ? (FACTION_COLORS[combatant.faction] ?? '#6B7280')
                  : '#6B7280';

                return (
                  <Card key={entry.combatant_id} className="mb-2">
                    <InitiativeQueueItem
                      entry={entry}
                      index={index}
                      isActive={isActive}
                      factionColor={factionColor}
                      onEditInitiative={onSetInitiative}
                      onSetTurnActionState={onSetTurnActionState}
                    />
                  </Card>
                );
              })}
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
}

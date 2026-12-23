/* ============================================================================
   DungeonMaster — CombatLogDrawer (Passo 31/50)
   Painel retrátil do log cronológico de combate com controles de Undo/Redo.
   ============================================================================ */

import { useCallback, useState } from 'react';
import { useBattleStore } from '../store';
import {
  Button,
  Input,
  Select,
  Badge,
  Panel,
  Card,
  EmptyState,
  Drawer,
} from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { CombatLogEntry, CombatLogEventType, UndoRedoStatus } from '../types';
import { COMBAT_LOG_EVENT_TYPES } from '../types';

const EVENT_FILTERS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'DAMAGE_HEAL', label: 'Dano & Cura' },
  { value: 'TURN_CONDITION', label: 'Turnos & Condições' },
  { value: 'MOVEMENT', label: 'Movimento' },
];

interface CombatLogDrawerProps {
  open: boolean;
  battleId: string;
  onClose: () => void;
}

export function CombatLogDrawer({ open, battleId, onClose }: CombatLogDrawerProps) {
  const {
    combatLog,
    undoRedoStatus,
    setUndoRedoStatus,
    undoLastBattleAction,
    redoBattleAction,
    appendCustomCombatLogNote,
    exportCombatLogMarkdown,
  } = useBattleStore((s) => ({
    combatLog: s.combatLog,
    undoRedoStatus: s.undoRedoStatus,
    setUndoRedoStatus: s.setUndoRedoStatus,
    undoLastBattleAction: s.undoLastBattleAction,
    redoBattleAction: s.redoBattleAction,
    appendCustomCombatLogNote: s.appendCustomCombatLogNote,
    exportCombatLogMarkdown: s.exportCombatLogMarkdown,
  }));

  const [filter, setFilter] = useState<string>('ALL');
  const [newNote, setNewNote] = useState('');
  const [isSecret, setIsSecret] = useState(false);
  const [exporting, setExporting] = useState(false);

  const filteredLog = useCallback(() => {
    if (filter === 'ALL') return combatLog;
    if (filter === 'DAMAGE_HEAL') {
      return combatLog.filter(
        (e) => e.event_type === 'DAMAGE_APPLIED' || e.event_type === 'HEAL_APPLIED'
      );
    }
    if (filter === 'TURN_CONDITION') {
      return combatLog.filter(
        (e) =>
          e.event_type === 'TURN_ADVANCED' ||
          e.event_type === 'ROUND_STARTED' ||
          e.event_type === 'CONDITION_ADDED' ||
          e.event_type === 'CONDITION_EXPIRED' ||
          e.event_type === 'UNDO_EXECUTED'
      );
    }
    if (filter === 'MOVEMENT') {
      return combatLog.filter(
        (e) =>
          e.event_type === 'TOKEN_MOVED' ||
          e.event_type === 'PROP_SPAWNED' ||
          e.event_type === 'DOOR_TOGGLED'
      );
    }
    return combatLog;
  }, [combatLog, filter]);

  const groupByRound = useCallback(() => {
    const groups: { round: number; entries: CombatLogEntry[] }[] = [];
    for (const entry of filteredLog()) {
      let group = groups.find((g) => g.round === entry.round);
      if (!group) {
        group = { round: entry.round, entries: [] };
        groups.push(group);
      }
      group.entries.push(entry);
    }
    return groups;
  }, [filteredLog]);

  const handleUndo = async () => {
    if (!undoRedoStatus.can_undo) return;
    await undoLastBattleAction(battleId);
    const status = await fetchUndoRedoStatus();
    setUndoRedoStatus(status);
  };

  const handleRedo = async () => {
    if (!undoRedoStatus.can_redo) return;
    await redoBattleAction(battleId);
    const status = await fetchUndoRedoStatus();
    setUndoRedoStatus(status);
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    await appendCustomCombatLogNote({
      battle_id: battleId,
      message: newNote.trim(),
      is_secret_gm_only: isSecret,
    });
    setNewNote('');
    setIsSecret(false);
    const status = await fetchUndoRedoStatus();
    setUndoRedoStatus(status);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const markdown = await exportCombatLogMarkdown({ battle_id: battleId });
      const blob = new Blob([markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `combate-${battleId}-${new Date().toISOString().slice(0, 10)}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const fetchUndoRedoStatus = async (): Promise<UndoRedoStatus> => {
    return undoRedoStatus;
  };

  const getEventIcon = (eventType: CombatLogEventType) => {
    return COMBAT_LOG_EVENT_TYPES[eventType].icon;
  };

  const getEventColor = (eventType: CombatLogEventType) => {
    return COMBAT_LOG_EVENT_TYPES[eventType].color;
  };

  const formatTime = (timestamp: string) => {
    try {
      return new Date(timestamp).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return timestamp;
    }
  };

  const getBadgeVariant = (eventType: CombatLogEventType) => {
    if (eventType === 'DAMAGE_APPLIED') return 'crimson';
    if (eventType === 'HEAL_APPLIED') return 'emerald';
    if (eventType === 'TURN_ADVANCED' || eventType === 'ROUND_STARTED') return 'gold';
    return 'slate';
  };

  if (!open) return null;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Log de Combate e Desfazer/Refazer"
      width="w-[600px]"
    >
      <div className="flex h-full flex-col gap-4">
        <Panel className="bg-dm-elevated border border-dm-border p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={!undoRedoStatus.can_undo}
                onClick={handleUndo}
              >
                <RpgIcon name="game-icons:undo" size={16} className="mr-2" />
                Desfazer
                {undoRedoStatus.pending_undo_label && (
                  <span className="ml-2 text-xs text-dm-muted">
                    ({undoRedoStatus.pending_undo_label})
                  </span>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!undoRedoStatus.can_redo}
                onClick={handleRedo}
              >
                <RpgIcon name="game-icons:redo" size={16} className="mr-2" />
                Refazer
                {undoRedoStatus.pending_redo_label && (
                  <span className="ml-2 text-xs text-dm-muted">
                    ({undoRedoStatus.pending_redo_label})
                  </span>
                )}
              </Button>
            </div>
            <div className="text-xs text-dm-muted">
              {undoRedoStatus.history_size} ação(ões) no histórico
            </div>
          </div>
        </Panel>

        <div className="flex flex-1 flex-col gap-2">
          <div className="flex items-center gap-2">
            <label className="text-xs text-dm-muted">Filtrar:</label>
            <Select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-48 text-xs"
            >
              {EVENT_FILTERS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex-1 overflow-y-auto rounded border border-dm-border bg-dm-bg p-3">
            {groupByRound().length === 0 ? (
              <EmptyState
                icon="game-icons:scroll"
                title="Sem eventos no log"
                description="Nenhum evento de combate registrado ainda."
                className="mx-auto mt-4"
              />
            ) : (
              <div className="space-y-3">
                {groupByRound().map((group) => (
                  <Card key={group.round} className="border border-dm-border-subtle p-3">
                    <div className="mb-2 flex items-center gap-2">
                      <div className="h-px flex-1 bg-dm-border" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-dm-muted">
                        Rodada {group.round}
                      </span>
                      <div className="h-px flex-1 bg-dm-border" />
                    </div>
                    <div className="space-y-1">
                      {group.entries.map((entry) => (
                        <div key={entry.id} className="flex items-start gap-2 text-xs">
                          <div className="mt-0.5">
                            <RpgIcon
                              name={getEventIcon(entry.event_type)}
                              size={14}
                              className={`text-${getEventColor(entry.event_type)}`}
                            />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-1">
                              <span className="text-dm-muted">{formatTime(entry.timestamp)}</span>
                              <Badge
                                variant={getBadgeVariant(entry.event_type)}
                                className="text-[10px]"
                              >
                                {COMBAT_LOG_EVENT_TYPES[entry.event_type].label}
                              </Badge>
                              {entry.is_secret_gm_only && (
                                <Badge variant="crimson" className="text-[10px]">
                                  Secreto
                                </Badge>
                              )}
                            </div>
                            <div className="text-dm-primary mt-0.5">
                              <strong>{entry.actor_name}:</strong> {entry.summary_text}
                            </div>
                            {entry.target_names.length > 0 && (
                              <div className="mt-0.5 text-[10px] text-dm-muted">
                                Alvos: {entry.target_names.join(', ')}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <Panel className="bg-dm-interactive border border-dm-border p-3">
            <div className="flex items-center gap-2">
              <Input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Digite uma nota rápida para o log de combate..."
                className="flex-1 text-xs"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsSecret((v) => !v)}
                className="text-xs"
              >
                {isSecret ? '👁️‍🗨️' : '👁️'}
              </Button>
              <Button
                variant="primary-gold"
                size="sm"
                disabled={!newNote.trim()}
                onClick={handleAddNote}
              >
                Adicionar
              </Button>
            </div>
          </Panel>

          <div className="flex justify-end">
            <Button variant="outline" size="sm" disabled={exporting} onClick={handleExport}>
              {exporting ? 'Exportando…' : 'Exportar Log (.md)'}
            </Button>
          </div>
        </div>
      </div>
    </Drawer>
  );
}

export default CombatLogDrawer;

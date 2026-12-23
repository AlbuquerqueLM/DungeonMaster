/* ============================================================================
   DungeonMaster — Bridge: Página de Batalha Atual (Passo 26/50 + 27/50)
   Tela principal da batalha ativa com tabuleiro tático (Passo 26) e
   rastreador de iniciativa / fila de ações (Passo 27).
   ============================================================================ */

import { useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import { EmptyState } from '@shared/components/ui/EmptyState';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import { Button } from '@shared/components/ui/Button';
import { Tooltip } from '@shared/components/ui/Tooltip';
import {
  useBattleStore,
  BattleTacticalCanvas,
  InitiativeTrackerDock,
  CombatLogDrawer,
  rollBattleInitiative,
  advanceCombatTurn,
  previousCombatTurn,
  setCombatantInitiativeManual,
  setCombatantTurnActionState,
  reorderInitiativeQueue,
  getInitiativeQueue,
  undoLastBattleAction,
  redoBattleAction,
  getUndoRedoStatus,
  type InitiativeMode,
  type CombatTurnState,
  type UndoRedoStatus,
} from '../current-battle';
import type { WorldMap, GridConfig } from '../../worldbuilding/grids/types';
import { DEFAULT_GRID_CONFIG } from '../../worldbuilding/grids/types';

/* --------------------------------------------------------------------------  
   Extrai paredes e luzes do fog_of_war_json do grid.
   -------------------------------------------------------------------------- */

function extractWallsAndLights(fogOfWarJson: string | null) {
  try {
    const config = JSON.parse(fogOfWarJson || '{}');
    return {
      walls: (config.wall_segments || []).map((w: any) => ({
        x1: w.x1,
        y1: w.y1,
        x2: w.x2,
        y2: w.y2,
        blocks_vision: w.wall_type === 'SOLID_WALL' || w.wall_type === 'TERRAIN_WALL',
      })),
      lights: (config.light_sources || []).map((l: any) => ({
        x: l.x,
        y: l.y,
        bright_radius_px: l.bright_radius_px,
        dim_radius_px: l.dim_radius_px,
        color: l.color,
        bright_intensity: l.bright_intensity,
        dim_intensity: l.dim_intensity,
      })),
      fogConfig: config,
    };
  } catch {
    return { walls: [], lights: [], fogConfig: null };
  }
}

export function CurrentBattlePage() {
  const { activeCampaignId } = useCampaignStore();
  const {
    activeBattle,
    activeState,
    gridMap,
    combatants,
    initiativeQueue,
    combatTurnState,
    initiativeMode,
    activeTurnCombatantId,
    isLoading,
    error,
    selectedCombatantId,
    selectCombatant,
    fetchActiveBattle,
    moveCombatant,
    toggleDoor,
    setHoverPosition,
    clearError,
    rollInitiative,
    advanceTurn,
    previousTurn,
    setInitiativeManual,
    setTurnActionState,
    reorderQueue,
    fetchInitiativeQueue,
    setAutoFocusCamera,
    undoLastBattleAction: storeUndoLastBattleAction,
    redoBattleAction: storeRedoBattleAction,
    getUndoRedoStatus: storeGetUndoRedoStatus,
  } = useBattleStore((s) => ({
    activeBattle: s.activeBattle,
    activeState: s.activeState,
    gridMap: s.gridMap,
    combatants: s.combatants,
    initiativeQueue: s.initiativeQueue,
    combatTurnState: s.turnState,
    initiativeMode: s.turnState?.initiative_mode ?? null,
    activeTurnCombatantId: s.activeTurnCombatantId,
    isLoading: s.isLoading,
    error: s.error,
    selectedCombatantId: s.selectedCombatantId,
    selectCombatant: s.selectCombatant,
    fetchActiveBattle: s.fetchActiveBattle,
    moveCombatant: s.moveCombatant,
    toggleDoor: s.toggleDoor,
    setHoverPosition: s.setHoverPosition,
    clearError: s.clearError,
    rollInitiative: s.rollInitiative,
    advanceTurn: s.advanceTurn,
    previousTurn: s.previousTurn,
    setInitiativeManual: s.setInitiativeManual,
    setTurnActionState: s.setTurnActionState,
    reorderQueue: s.reorderQueue,
    fetchInitiativeQueue: s.fetchInitiativeQueue,
    setAutoFocusCamera: s.setAutoFocusCamera,
    undoLastBattleAction: s.undoLastBattleAction,
    redoBattleAction: s.redoBattleAction,
    getUndoRedoStatus: s.getUndoRedoStatus,
  }));

  const [gridConfig, setGridConfig] = useState<GridConfig | null>(null);
  const [dockMode, setDockMode] = useState<'horizontal' | 'side'>('side');
  const [undoRedoStatus, setUndoRedoStatus] = useState<UndoRedoStatus>({
    can_undo: false,
    can_redo: false,
    pending_undo_label: null,
    pending_redo_label: null,
    history_size: 0,
  });
  const [logDrawerOpen, setLogDrawerOpen] = useState(false);

  useEffect(() => {
    if (activeCampaignId) {
      fetchActiveBattle(activeCampaignId);
    }
  }, [activeCampaignId, fetchActiveBattle]);

  useEffect(() => {
    if (activeBattle?.id) {
      fetchInitiativeQueue(activeBattle.id);
      storeGetUndoRedoStatus(activeBattle.id).then((status: UndoRedoStatus) => {
        setUndoRedoStatus(status);
      });
    }
  }, [activeBattle?.id, fetchInitiativeQueue, storeGetUndoRedoStatus]);

  useEffect(() => {
    if (gridMap) {
      try {
        const gc = JSON.parse(gridMap.grid_config_json) as Partial<GridConfig>;
        setGridConfig({ ...DEFAULT_GRID_CONFIG, ...gc });
      } catch {
        setGridConfig(DEFAULT_GRID_CONFIG);
      }
    }
  }, [gridMap]);

  if (isLoading && !activeBattle) {
    return (
      <div className="dm-card mx-auto mt-10 flex min-h-[400px] max-w-2xl flex-col items-center justify-center p-6">
        <RpgIcon name="game-icons:hourglass" size={48} className="text-dm-muted" spin />
        <p className="mt-4 text-dm-muted">Carregando batalha ativa…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dm-card mx-auto mt-10 max-w-2xl p-6">
        <div className="mb-4 flex items-center gap-2">
          <RpgIcon name="game-icons:alert" size={24} className="text-dm-accent-crimson" />
          <span className="text-sm text-dm-accent-crimson">Erro</span>
        </div>
        <p className="text-sm text-dm-muted">{error}</p>
        <Button variant="ghost" onClick={clearError}>
          Dismiss
        </Button>
      </div>
    );
  }

  if (!activeBattle) {
    return (
      <div className="dm-card mx-auto mt-10 flex min-h-[400px] max-w-2xl flex-col items-center justify-center p-6">
        <RpgIcon name="game-icons:crossed-swords" size={64} className="text-dm-muted" />
        <h3 className="mt-4 text-lg font-semibold text-dm-primary">
          Nenhuma Batalha Ativa
        </h3>
        <p className="mt-2 text-dm-muted">
          Não há encontro marcado como 'Ativo' nesta campanha.
        </p>
        <Button
          variant="primary-gold"
          className="mt-4"
          onClick={() => {
            alert('Abra a aba Listas de Batalhas para ativar um encontro.');
          }}
        >
          Ir para Listas de Batalhas
        </Button>
      </div>
    );
  }

  const { walls, lights, fogConfig: fwConfig } = extractWallsAndLights(
    gridMap?.fog_of_war_json ?? '{}'
  );

  const currentRound = combatTurnState?.current_round ?? activeBattle.current_round;
  const currentTurnIndex = combatTurnState?.current_turn_index ?? 0;

  return (
    <div className="dm-bg-obsidian dm-border-subtle rounded-lg border p-4 h-full flex flex-col">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">{activeBattle.name}</h2>
          <p className="text-sm text-dm-muted">
            Rodada {currentRound} • {combatants.length} combatente(s)
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDockMode(dockMode === 'side' ? 'horizontal' : 'side')}
          >
            {dockMode === 'side' ? 'Barra Superior' : 'Painel Lateral'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => selectCombatant(null)}>
            Deselecionar
          </Button>
          <div className="h-6 w-px bg-dm-border-self mx-1" />
          <Tooltip content="Desfazer última ação (Ctrl+Z)">
            <Button
              variant="outline"
              size="sm"
              disabled={!undoRedoStatus.can_undo}
              onClick={() => {
                storeUndoLastBattleAction(activeBattle!.id);
                storeGetUndoRedoStatus(activeBattle!.id).then((s: UndoRedoStatus) =>
                  setUndoRedoStatus(s)
                );
              }}
            >
              <RpgIcon name="game-icons:undo" size={14} className="mr-1" />
              Desfazer
            </Button>
          </Tooltip>
          <Tooltip content="Refazer ação desfeita (Ctrl+Y)">
            <Button
              variant="outline"
              size="sm"
              disabled={!undoRedoStatus.can_redo}
              onClick={() => {
                storeRedoBattleAction(activeBattle!.id);
                storeGetUndoRedoStatus(activeBattle!.id).then((s: UndoRedoStatus) =>
                  setUndoRedoStatus(s)
                );
              }}
            >
              <RpgIcon name="game-icons:redo" size={14} className="mr-1" />
              Refazer
            </Button>
          </Tooltip>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLogDrawerOpen(true)}
          >
            <RpgIcon name="game-icons:scroll" size={14} className="mr-1" />
            Log de Combate
          </Button>
        </div>
      </div>

      {/* Rastreador de Iniciativa (Passo 27/50) */}
      <InitiativeTrackerDock
        mode={dockMode}
        combatants={combatants}
        initiativeQueue={initiativeQueue}
        combatTurnState={combatTurnState}
        initiativeMode={initiativeMode as InitiativeMode}
        onRollInitiative={(mode: InitiativeMode) => {
          rollInitiative({ battle_id: activeBattle.id, mode });
        }}
        onAdvanceTurn={() => {
          advanceTurn({ battle_id: activeBattle.id });
        }}
        onPreviousTurn={() => {
          previousTurn({ battle_id: activeBattle.id });
        }}
        onSetInitiative={(combatantId: string, value: number) => {
          setInitiativeManual({
            battle_id: activeBattle.id,
            combatant_id: combatantId,
            new_initiative: value,
          });
        }}
        onSetTurnActionState={(combatantId: string, state) => {
          setTurnActionState({
            battle_id: activeBattle.id,
            combatant_id: combatantId,
            state,
          });
        }}
        onReorder={(orderedIds: string[]) => {
          reorderQueue({
            battle_id: activeBattle.id,
            ordered_combatant_ids: orderedIds,
          });
        }}
        className={dockMode === 'side' ? 'h-64' : 'h-20 mb-4'}
      />

      <div className="flex-1 relative">
        <BattleTacticalCanvas
          map={gridMap!}
          gridConfig={gridConfig ?? DEFAULT_GRID_CONFIG}
          combatants={combatants}
          selectedCombatantId={selectedCombatantId}
          walls={walls}
          lights={lights}
          fogConfig={fwConfig}
          playerVision={true}
          onCombatantMoved={(combatantId, x, y) => {
            moveCombatant({
              battle_id: activeBattle.id,
              combatant_id: combatantId,
              target_grid_x: x,
              target_grid_y: y,
            });
          }}
          className="h-full w-full"
        />
      </div>

      {error && (
        <div className="mt-2 p-3 dm-bg-accent-crimson/10 dm-border-crimson/20 rounded-md border text-xs text-dm-accent-crimson">
          {error}
        </div>
      )}

      <CombatLogDrawer
        open={logDrawerOpen}
        battleId={activeBattle.id}
        onClose={() => setLogDrawerOpen(false)}
      />
    </div>
  );
}

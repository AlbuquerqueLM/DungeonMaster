/* ============================================================================
   DungeonMaster — Bridge: Página de Batalha Atual (Passo 26/50)
   Re-exporta o BattleTacticalCanvas para o caminho esperado pelo Navigation Registry.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import { EmptyState } from '@shared/components/ui/EmptyState';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import { Button } from '@shared/components/ui/Button';
import { useBattleStore, BattleTacticalCanvas } from '../current-battle';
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
    isLoading,
    error,
    selectedCombatantId,
    selectCombatant,
    fetchActiveBattle,
    moveCombatant,
    toggleDoor,
    setHoverPosition,
    clearError,
  } = useBattleStore((s) => ({
    activeBattle: s.activeBattle,
    activeState: s.activeState,
    gridMap: s.gridMap,
    combatants: s.combatants,
    isLoading: s.isLoading,
    error: s.error,
    selectedCombatantId: s.selectedCombatantId,
    selectCombatant: s.selectCombatant,
    fetchActiveBattle: s.fetchActiveBattle,
    moveCombatant: s.moveCombatant,
    toggleDoor: s.toggleDoor,
    setHoverPosition: s.setHoverPosition,
    clearError: s.clearError,
  }));

  const [gridConfig, setGridConfig] = useState<GridConfig | null>(null);

  useEffect(() => {
    if (activeCampaignId) {
      fetchActiveBattle(activeCampaignId);
    }
  }, [activeCampaignId, fetchActiveBattle]);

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
        <h3 className="mt-4 text-lg font-semibold text-dm-primary">Nenhuma Batalha Ativa</h3>
        <p className="mt-2 text-dm-muted">
          Não há encontro marcado como 'Ativo' nesta campanha.
        </p>
        <Button
          variant="primary-gold"
          mt-4
          onClick={() => {
            // Redirecionamento para Listas de Batalhas (Passo 25/50 — não implementado ainda)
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

  return (
    <div className="dm-bg-obsidian dm-border-subtle rounded-lg border p-4 h-full flex flex-col">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">{activeBattle.name}</h2>
          <p className="text-sm text-dm-muted">
            Rodada {activeBattle.current_round} • {combatants.length} combatente(s)
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => selectCombatant(null)}>
            Deselecionar
          </Button>
        </div>
      </div>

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
    </div>
  );
}

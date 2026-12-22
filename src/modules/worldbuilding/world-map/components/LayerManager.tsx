/* ============================================================================
   DungeonMaster — LayerManager (Passo 18/50)
   Controle de camadas do mapa: liga/desliga individualmente posição da party,
   lugares visitados/não visitados, territórios, rotas e notas secretas.
   ============================================================================ */

import { useWorldMapStore } from '../../world-map/store';
import type { MapLayer } from '../../world-map/types';

const LAYER_LABELS: Record<MapLayer, string> = {
  party: 'Posição da Party',
  visited: 'Lugares Visitados',
  unvisited: 'Lugares Não Visitados',
  territories: 'Territórios de Facções',
  routes: 'Rotas Salvas',
  secret_notes: 'Notas Secretas do GM',
};

const LAYER_COLORS: Record<MapLayer, string> = {
  party: '#dc2626',
  visited: '#22c55e',
  unvisited: '#6b7280',
  territories: '#3b82f6',
  routes: '#a855f7',
  secret_notes: '#6366f1',
};

interface LayerManagerProps {
  className?: string;
}

export function LayerManager({ className }: LayerManagerProps) {
  const { layerVisibility, toggleLayer } = useWorldMapStore((s) => ({
    layerVisibility: s.layerVisibility,
    toggleLayer: s.toggleLayer,
  }));

  return (
    <div
      className={[
        'dm-bg-obsidian/90 dm-border-subtle z-50 rounded-lg border p-3 shadow-lg',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      <div className="dm-text-[10px] dm-font-display dm-text-primary mb-2 uppercase">Camadas</div>
      <div className="space-y-1">
        {Object.entries(LAYER_LABELS).map(([layer, label]) => {
          const mapLayer = layer as MapLayer;
          const isActive = layerVisibility[mapLayer];
          return (
            <label
              key={layer}
              onClick={() => toggleLayer(mapLayer)}
              className="dm-text-xs dm-text-primary hover:dm-text-gold group flex cursor-pointer items-center gap-2 transition-colors"
            >
              <input
                type="checkbox"
                checked={isActive}
                onChange={() => toggleLayer(mapLayer)}
                className="dm-bg-interactive dm-border-subtle dm-text-gold focus:dm-ring-gold h-3 w-3 rounded border"
              />
              <span className={`dm-text-xs ${isActive ? 'dm-text-primary' : 'dm-text-muted'}`}>
                {label}
              </span>
              <span
                className={`h-2 w-2 rounded-full ${LAYER_COLORS[mapLayer]} ${
                  isActive ? 'opacity-100' : 'opacity-20'
                }`}
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}

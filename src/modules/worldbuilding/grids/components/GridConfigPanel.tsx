/* ============================================================================
   DungeonMaster — GridConfigPanel (Passo 22/50)
   Painel lateral de configuração do grid tático: tipo de malha, tamanho de
   célula, cor/opacidade da linha, escala e unidade, modo de exploração e
   iluminação ambiente, com assistente de alinhamento 3×3.
   ============================================================================ */

import { useCallback } from 'react';
import { useGridStore } from '../store';
import { Button, Select, NumberStepper } from '@shared/components/ui';
import type { GridConfig, GridType, ExplorationMode, AmbientLight, ScaleUnit } from '../types';

interface GridConfigPanelProps {
  className?: string;
}

export function GridConfigPanel({ className }: GridConfigPanelProps) {
  const {
    gridConfig,
    setGridConfig,
    alignmentMode,
    setAlignmentMode,
    alignmentCellSize,
    alignmentOffsetX,
    alignmentOffsetY,
    setAlignmentValues,
    activeGrid,
  } = useGridStore((s) => ({
    gridConfig: s.gridConfig,
    setGridConfig: s.setGridConfig,
    alignmentMode: s.alignmentMode,
    setAlignmentMode: s.setAlignmentMode,
    alignmentCellSize: s.alignmentCellSize,
    alignmentOffsetX: s.alignmentOffsetX,
    alignmentOffsetY: s.alignmentOffsetY,
    setAlignmentValues: s.setAlignmentValues,
    activeGrid: s.activeGrid,
  }));

  const handleApplyAlignment = useCallback(() => {
    if (!activeGrid) return;
    const newConfig: Partial<GridConfig> = {
      cell_size_px: alignmentCellSize,
      offset_x_px: alignmentOffsetX,
      offset_y_px: alignmentOffsetY,
    };
    setGridConfig(newConfig);
  }, [activeGrid, alignmentCellSize, alignmentOffsetX, alignmentOffsetY, setGridConfig]);

  return (
    <div
      className={[
        'dm-bg-obsidian dm-border-subtle flex h-full flex-col overflow-hidden p-4',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      <div className="dm-border-subtle flex items-center gap-2 border-b px-4 py-3">
        <span className="dm-text-[10px] dm-text-muted uppercase">Malha &amp; Escala</span>
      </div>

      <div className="space-y-4 p-4">
        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Tipo de malha</label>
          <Select
            value={gridConfig.grid_type}
            onChange={(e) => setGridConfig({ grid_type: e.target.value as GridType })}
          >
            {Object.entries({
              SQUARE: 'Quadrada',
              HEX_POINTY: 'Hexagonal (Vértice)',
              HEX_FLAT: 'Hexagonal (Lado)',
              NONE: 'Sem Malha',
            }).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Tamanho da célula (px)
          </label>
          <NumberStepper
            value={gridConfig.cell_size_px}
            onChange={(v) => setGridConfig({ cell_size_px: v })}
            min={1}
            step={0.5}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Deslocamento X (px)
          </label>
          <NumberStepper
            value={gridConfig.offset_x_px}
            onChange={(v) => setGridConfig({ offset_x_px: v })}
            step={0.5}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Deslocamento Y (px)
          </label>
          <NumberStepper
            value={gridConfig.offset_y_px}
            onChange={(v) => setGridConfig({ offset_y_px: v })}
            step={0.5}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Cor da linha</label>
          <input
            type="color"
            value={gridConfig.line_color}
            onChange={(e) => setGridConfig({ line_color: e.target.value })}
            className="h-3 w-8 cursor-pointer border-none bg-transparent"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Opacidade da linha
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={gridConfig.line_opacity}
            onChange={(e) => setGridConfig({ line_opacity: parseFloat(e.target.value) })}
            className="w-full"
          />
          <span className="dm-text-[10px] dm-text-muted text-right">
            {(gridConfig.line_opacity * 100).toFixed(0)}%
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Escala por célula
          </label>
          <div className="flex items-center gap-2">
            <NumberStepper
              value={gridConfig.scale_per_cell}
              onChange={(v) => setGridConfig({ scale_per_cell: v })}
              min={0.1}
              step={0.1}
            />
            <Select
              value={gridConfig.scale_unit}
              onChange={(e) => setGridConfig({ scale_unit: e.target.value as ScaleUnit })}
              className="w-24"
            >
              {Object.entries({
                metros: 'Metros (m)',
                pés: 'Pés (ft)',
                jardas: 'Jardas (yd)',
                milhas: 'Milhas',
                km: 'Kilômetros (km)',
              }).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Modo de exploração
          </label>
          <Select
            value={gridConfig.exploration_mode}
            onChange={(e) => setGridConfig({ exploration_mode: e.target.value as ExplorationMode })}
          >
            <option value="OPEN_ALL">Mapa Aberto (Visível a Todos)</option>
            <option value="FOG_OF_WAR">Névoa de Guerra (Exploração)</option>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Luz ambiente</label>
          <Select
            value={gridConfig.ambient_light}
            onChange={(e) => setGridConfig({ ambient_light: e.target.value as AmbientLight })}
          >
            <option value="BRIGHT_DAY">Dia Claro</option>
            <option value="DIM_TWILIGHT">Penumbra</option>
            <option value="PITCH_DARK">Escuridão Total</option>
          </Select>
        </div>

        {/* Assistente de alinhamento 3×3 */}
        <div className="dm-border-subtle rounded-lg border p-3">
          <div className="dm-flex dm-items-center mb-3 gap-2">
            <button
              onClick={() => setAlignmentMode(!alignmentMode)}
              className={[
                'dm-flex dm-items-center dm-rounded-md dm-border dm-px-2 dm-py-1 dm-text-xs gap-2 transition-colors',
                alignmentMode
                  ? 'dm-bg-accent-gold/10 dm-border-gold dm-text-primary'
                  : 'dm-bg-interactive dm-border-subtle dm-text-secondary hover:dm-bg-elevated',
              ].join('')}
            >
              <span className="h-3 w-3">{alignmentMode ? '✓' : '○'}</span>
              <span>Assistente de Alinhamento 3×3</span>
            </button>
          </div>

          {alignmentMode && (
            <div className="space-y-2">
              <div className="flex flex-col gap-1">
                <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
                  Tamanho da célula
                </label>
                <NumberStepper
                  value={alignmentCellSize}
                  onChange={(v) => setAlignmentValues({ cellSize: v })}
                  min={1}
                  step={0.5}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Offset X</label>
                <NumberStepper
                  value={alignmentOffsetX}
                  onChange={(v) => setAlignmentValues({ offsetX: v })}
                  step={0.5}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Offset Y</label>
                <NumberStepper
                  value={alignmentOffsetY}
                  onChange={(v) => setAlignmentValues({ offsetY: v })}
                  step={0.5}
                />
              </div>
              <div className="dm-flex dm-justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setAlignmentMode(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="primary-gold"
                  size="sm"
                  onClick={handleApplyAlignment}
                  disabled={!activeGrid}
                >
                  Aplicar ao Grid
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

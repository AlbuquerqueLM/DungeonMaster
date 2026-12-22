/* ============================================================================
   DungeonMaster — GridAlignmentTool (Passo 22/50)
   Assistente interativo de alinhamento de grid para mapas importados.
   Permite desenhar um retângulo de calibração 3×3 para calcular
   automaticamente cell_size_px, offset_x_px e offset_y_px com precisão decimal.
   ============================================================================ */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useGridStore } from '../store';
import { Button } from '@shared/components/ui';
import type { GridConfig } from '../types';

interface GridAlignmentToolProps {
  className?: string;
  onConfigChange: (config: Partial<GridConfig>) => void;
}

export function GridAlignmentTool({ className, onConfigChange }: GridAlignmentToolProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startX, setStartX] = useState(0);
  const [startY, setStartY] = useState(0);
  const [currentX, setCurrentX] = useState(0);
  const [currentY, setCurrentY] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [calculatedCellSize, setCalculatedCellSize] = useState(0);
  const [calculatedOffsetX, setCalculatedOffsetX] = useState(0);
  const [calculatedOffsetY, setCalculatedOffsetY] = useState(0);

  const { setAlignmentValues } = useGridStore((s) => ({
    setAlignmentValues: s.setAlignmentValues,
  }));

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setIsDrawing(true);
    setStartX(e.clientX - rect.left);
    setStartY(e.clientY - rect.top);
    setCurrentX(e.clientX - rect.left);
    setCurrentY(e.clientY - rect.top);
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawing) return;
      const rect = e.currentTarget.getBoundingClientRect();
      setCurrentX(e.clientX - rect.left);
      setCurrentY(e.clientY - rect.top);
    },
    [isDrawing]
  );

  const handleMouseUp = useCallback(() => {
    if (!isDrawing) return;
    setIsDrawing(false);

    const width = Math.abs(currentX - startX);
    const height = Math.abs(currentY - startY);
    const minX = Math.min(startX, currentX);
    const minY = Math.min(startY, currentY);

    const cellSizeX = width / 3;
    const cellSizeY = height / 3;
    const cellSize = (cellSizeX + cellSizeY) / 2;

    const offsetX = minX;
    const offsetY = minY;

    setCalculatedCellSize(cellSize);
    setCalculatedOffsetX(offsetX);
    setCalculatedOffsetY(offsetY);
    setShowResults(true);
  }, [startX, startY, currentX, currentY, isDrawing]);

  const handleApply = useCallback(() => {
    onConfigChange({
      cell_size_px: calculatedCellSize,
      offset_x_px: calculatedOffsetX,
      offset_y_px: calculatedOffsetY,
    });
    setAlignmentValues({
      cellSize: calculatedCellSize,
      offsetX: calculatedOffsetX,
      offsetY: calculatedOffsetY,
    });
    setShowResults(false);
  }, [
    calculatedCellSize,
    calculatedOffsetX,
    calculatedOffsetY,
    onConfigChange,
    setAlignmentValues,
  ]);

  // Draw preview on animation frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!isDrawing && !showResults) return;

    const x = Math.min(startX, currentX);
    const y = Math.min(startY, currentY);
    const w = Math.abs(currentX - startX);
    const h = Math.abs(currentY - startY);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    const cellW = w / 3;
    const cellH = h / 3;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);

    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * cellW, y);
      ctx.lineTo(x + i * cellW, y + h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, y + i * cellH);
      ctx.lineTo(x + w, y + i * cellH);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }, [startX, startY, currentX, currentY, isDrawing, showResults]);

  return (
    <div
      className={['dm-bg-obsidian dm-border-subtle rounded-lg border p-4', className]
        .filter(Boolean)
        .join('')}
    >
      <div className="dm-flex dm-items-center mb-3 gap-2">
        <span className="dm-text-[10px] dm-text-muted flex-1 uppercase">
          Assistente de Alinhamento 3×3
        </span>
        <span className="dm-text-[10px] dm-accent-gold">
          {showResults ? 'Pronto para aplicar' : 'Desenhe no canvas'}
        </span>
      </div>

      <div className="dm-relative dm-bg-slate/20 dm-border dm-border-subtle dm-cursor-crosshair h-64 rounded-md">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>

      {showResults && (
        <div className="mt-3 space-y-2">
          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
              Tamanho da célula
            </label>
            <span className="dm-text-xs dm-text-primary font-mono">
              {calculatedCellSize.toFixed(2)} px
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Offset X</label>
            <span className="dm-text-xs dm-text-primary font-mono">
              {calculatedOffsetX.toFixed(2)} px
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Offset Y</label>
            <span className="dm-text-xs dm-text-primary font-mono">
              {calculatedOffsetY.toFixed(2)} px
            </span>
          </div>
          <div className="dm-flex dm-justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowResults(false)}>
              Redesenhar
            </Button>
            <Button variant="primary-gold" size="sm" onClick={handleApply}>
              Aplicar ao Grid
            </Button>
          </div>
        </div>
      )}

      {!showResults && (
        <div className="dm-text-[10px] dm-text-muted mt-2 text-center">
          Clique e arraste sobre a imagem para desenhar um retângulo que abranja exatamente 3×3
          células da grade do mapa.
        </div>
      )}
    </div>
  );
}

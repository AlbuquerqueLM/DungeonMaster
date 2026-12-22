/* ============================================================================
   DungeonMaster — MiniMap (Passo 10/50)
   Minimap customizado do canvas de narração no canto inferior direito.
   ============================================================================ */

import { useCallback } from 'react';
import { MiniMap as XYFlowMiniMap, useReactFlow } from '@xyflow/react';
import { Button } from '@shared/components/ui';
import { useNarrationStore } from '../store';

export function NarrationMiniMap() {
  const { fitView, zoomIn, zoomOut } = useReactFlow();
  const { viewport } = useNarrationStore();

  const handleFitView = useCallback(() => {
    fitView({ padding: 0.1 });
  }, [fitView]);

  const handleZoomIn = useCallback(() => {
    zoomIn({ duration: 200 });
  }, [zoomIn]);

  const handleZoomOut = useCallback(() => {
    zoomOut({ duration: 200 });
  }, [zoomOut]);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      <XYFlowMiniMap
        nodeBorderRadius={2}
        className="h-32 w-48 rounded-lg border border-gray-600 bg-gray-900/80 shadow-2xl"
        pannable={false}
        zoomable={false}
      />
      <div className="flex gap-1">
        <Button
          variant="outline"
          size="sm"
          onClick={handleFitView}
          className="flex-1 px-2 py-1 text-[10px]"
          leftIcon="game-icons:magnifying-glass"
        >
          Ajustar
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleZoomOut}
          className="px-2 py-1 text-[10px]"
          leftIcon="game-icons:zoom-out"
        >
          −
        </Button>
        <span className="font-mono text-[10px] text-gray-400">
          {Math.round(viewport.zoom * 100)}%
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={handleZoomIn}
          className="px-2 py-1 text-[10px]"
          leftIcon="game-icons:zoom-in"
        >
          +
        </Button>
      </div>
    </div>
  );
}

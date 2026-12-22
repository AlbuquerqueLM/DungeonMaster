/* ============================================================================
   DungeonMaster — TerritoryTool (Passo 18/50)
   Ferramenta de demarcação de territórios/facções como polígonos vetoriais
   sobre o mapa cartográfico. Acionada com atalho 'T'.
   ============================================================================ */

import { useEffect, useRef } from 'react';
import * as PIXI from 'pixi.js';
import type { MapVertex } from '../../world-map/types';
import { useWorldMapStore } from '../../world-map/store';

interface TerritoryToolProps {
  mapWidth: number;
  mapHeight: number;
  onVerticesChange: (vertices: MapVertex[]) => void;
  onSaveTerritory: (
    name: string,
    factionName: string,
    vertices: MapVertex[],
    fillColor: string,
    borderColor: string,
    opacity: number
  ) => void;
}

export function TerritoryTool({ onSaveTerritory }: TerritoryToolProps) {
  const { territoryTool, setTerritoryTool, addTerritoryVertex, clearTerritory, activeMap } =
    useWorldMapStore((s) => ({
      territoryTool: s.territoryTool,
      setTerritoryTool: s.setTerritoryTool,
      addTerritoryVertex: s.addTerritoryVertex,
      clearTerritory: s.clearTerritory,
      activeMap: s.activeMap,
    }));

  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const territoryContainerRef = useRef<PIXI.Container | null>(null);

  /* --------------------------------------------------------------------------
     Inicialização do PixiJS
     -------------------------------------------------------------------------- */
  useEffect(() => {
    if (!containerRef.current || appRef.current) return;

    const app = new PIXI.Application({
      resizeTo: containerRef.current,
      autoDensity: true,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      backgroundAlpha: 0,
    });
    containerRef.current.appendChild(app.view as HTMLCanvasElement);
    appRef.current = app;

    const territoryContainer = new PIXI.Container();
    app.stage.addChild(territoryContainer);
    territoryContainerRef.current = territoryContainer;

    return () => {
      app.destroy(true, { children: true });
      appRef.current = null;
      territoryContainerRef.current = null;
    };
  }, []);

  /* --------------------------------------------------------------------------
     Input: clique adiciona vértice
     -------------------------------------------------------------------------- */
  useEffect(() => {
    if (!territoryTool.active) return;
    const el = containerRef.current;
    if (!el) return;

    const onClick = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      addTerritoryVertex(x, y);
    };

    el.addEventListener('click', onClick);
    return () => el.removeEventListener('click', onClick);
  }, [territoryTool.active, addTerritoryVertex]);

  /* --------------------------------------------------------------------------
     JSX: HUD do território
     -------------------------------------------------------------------------- */
  if (!territoryTool.active) return null;

  return (
    <>
      <div ref={containerRef} className="pointer-events-none absolute inset-0" />
      <div className="dm-bg-obsidian/90 dm-border-subtle absolute left-4 top-4 z-50 rounded-lg border p-4 shadow-lg">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="dm-text-sm dm-font-display dm-text-primary">Demarcar Território</h3>
          <button
            onClick={() => {
              setTerritoryTool({ active: false });
              clearTerritory();
            }}
            className="dm-text-xs dm-text-muted hover:dm-text-primary"
          >
            Fechar (T)
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex flex-col gap-1">
            <label className="dm-text-[10px] dm-text-muted uppercase">Nome do território</label>
            <input
              type="text"
              value={territoryTool.territoryName}
              onChange={(e) => setTerritoryTool({ territoryName: e.target.value })}
              placeholder="Ex: Reino de Valoria"
              className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary focus:dm-outline-none w-full rounded border px-2 py-1"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-text-[10px] dm-text-muted uppercase">Facção / Senhorio</label>
            <input
              type="text"
              value={territoryTool.factionName}
              onChange={(e) => setTerritoryTool({ factionName: e.target.value })}
              placeholder="Ex: Casa dos Dragões"
              className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary focus:dm-outline-none w-full rounded border px-2 py-1"
            />
          </div>

          <div className="dm-text-[10px] dm-text-muted mb-1">
            Vértices: {territoryTool.vertices.length}{' '}
            {territoryTool.vertices.length >= 3 ? '(polígono fechado)' : ''}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => {
                if (!activeMap || territoryTool.vertices.length < 3) return;
                onSaveTerritory(
                  territoryTool.territoryName || 'Território sem nome',
                  territoryTool.factionName || '',
                  territoryTool.vertices,
                  '#00ff00',
                  '#00ff00',
                  0.2
                );
                setTerritoryTool({ active: false });
                clearTerritory();
              }}
              disabled={territoryTool.vertices.length < 3}
              className="dm-bg-gold dm-text-inverse dm-border-none dm-text-xs dm-font-bold hover:dm-bg-gold/90 disabled:dm-text-muted disabled:dm-bg-interactive/50 rounded px-3 py-1.5"
            >
              Salvar Território
            </button>
            <button
              onClick={() => {
                clearTerritory();
              }}
              className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary hover:dm-text-primary rounded border px-3 py-1.5"
            >
              Limpar
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

/* ============================================================================
   DungeonMaster — TravelRulerTool (Passo 18/50)
   Régua tática multi-ponto para medição de distância e tempo de viagem
   sobre mapas cartográficos. Acionada com atalho 'R'.
   ============================================================================ */

import { useEffect, useRef } from 'react';
import * as PIXI from 'pixi.js';
import type { MapVertex, TransportMode, TerrainModifier } from '../../world-map/types';
import { useWorldMapStore } from '../../world-map/store';
import { TRANSPORT_MODES, TERRAIN_MODIFIERS, HOURS_PER_TRAVEL_DAY } from '../../world-map/types';

interface TravelRulerToolProps {
  mapWidth: number;
  mapHeight: number;
  onWaypointsChange: (waypoints: MapVertex[]) => void;
  onSaveRoute: (name: string, waypoints: MapVertex[], distance: number, hours: number) => void;
}

export function TravelRulerTool({ onWaypointsChange, onSaveRoute }: TravelRulerToolProps) {
  const { travelRuler, setTravelRuler, addWaypoint, clearWaypoints, calculateTravel, activeMap } =
    useWorldMapStore((s) => ({
      travelRuler: s.travelRuler,
      setTravelRuler: s.setTravelRuler,
      addWaypoint: s.addWaypoint,
      clearWaypoints: s.clearWaypoints,
      calculateTravel: s.calculateTravel,
      saveMapAnnotations: s.saveMapAnnotations,
      activeMap: s.activeMap,
    }));

  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const rulerContainerRef = useRef<PIXI.Container | null>(null);

  useEffect(() => {
    setTravelRuler({
      active: travelRuler.active,
      waypoints: travelRuler.waypoints,
      totalDistance: travelRuler.totalDistance,
      estimatedHours: travelRuler.estimatedHours,
      transportMode: travelRuler.transportMode,
      terrainModifier: travelRuler.terrainModifier,
      customSpeed: travelRuler.customSpeed,
      customTerrainMultiplier: travelRuler.customTerrainMultiplier,
    });
  }, [travelRuler, setTravelRuler]);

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

    const rulerContainer = new PIXI.Container();
    app.stage.addChild(rulerContainer);
    rulerContainerRef.current = rulerContainer;

    return () => {
      app.destroy(true, { children: true });
      appRef.current = null;
      rulerContainerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!travelRuler.active) return;
    const el = containerRef.current;
    if (!el) return;

    const onClick = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      addWaypoint(x, y);
      calculateTravel();
      onWaypointsChange([...travelRuler.waypoints, { x, y }]);
    };

    el.addEventListener('click', onClick);
    return () => el.removeEventListener('click', onClick);
  }, [travelRuler.active, addWaypoint, calculateTravel, onWaypointsChange, travelRuler.waypoints]);

  const modeCfg = TRANSPORT_MODES[travelRuler.transportMode];
  const terrainCfg = TERRAIN_MODIFIERS[travelRuler.terrainModifier];
  const speed = travelRuler.customSpeed > 0 ? travelRuler.customSpeed : modeCfg.baseSpeed;
  const multiplier =
    travelRuler.customTerrainMultiplier > 0
      ? travelRuler.customTerrainMultiplier
      : terrainCfg.multiplier;
  const effectiveSpeed = speed * multiplier;
  const estimatedHours =
    travelRuler.totalDistance > 0 && effectiveSpeed > 0
      ? travelRuler.totalDistance / effectiveSpeed
      : 0;
  const travelDays = estimatedHours / HOURS_PER_TRAVEL_DAY;

  const handleSaveRoute = () => {
    if (!activeMap || travelRuler.waypoints.length < 2) return;
    onSaveRoute(
      `Rota ${new Date().toLocaleDateString()}`,
      travelRuler.waypoints,
      travelRuler.totalDistance,
      estimatedHours
    );
  };

  if (!travelRuler.active) return null;

  return (
    <>
      <div ref={containerRef} className="pointer-events-none absolute inset-0" />
      <div className="dm-bg-obsidian/90 dm-border-subtle absolute left-4 top-4 z-50 rounded-lg border p-4 shadow-lg">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="dm-text-sm dm-font-display dm-text-primary">Régua de Viagem</h3>
          <button
            onClick={() => {
              setTravelRuler({ active: false });
              clearWaypoints();
            }}
            className="dm-text-xs dm-text-muted hover:dm-text-primary"
          >
            Fechar (R)
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex flex-col gap-1">
            <label className="dm-text-[10px] dm-text-muted uppercase">Meio de transporte</label>
            <select
              value={travelRuler.transportMode}
              onChange={(e) =>
                setTravelRuler({
                  transportMode: e.target.value as TransportMode,
                })
              }
              className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary focus:dm-outline-none rounded border px-2 py-1"
            >
              {Object.entries(TRANSPORT_MODES).map(([key, val]) => (
                <option key={key} value={key as TransportMode}>
                  {val.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-text-[10px] dm-text-muted uppercase">Terreno</label>
            <select
              value={travelRuler.terrainModifier}
              onChange={(e) =>
                setTravelRuler({
                  terrainModifier: e.target.value as TerrainModifier,
                })
              }
              className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary focus:dm-outline-none rounded border px-2 py-1"
            >
              {Object.entries(TERRAIN_MODIFIERS).map(([key, val]) => (
                <option key={key} value={key as TerrainModifier}>
                  {val.label}
                </option>
              ))}
            </select>
          </div>

          <div className="dm-bg-elevated dm-border-subtle rounded border p-2">
            <div className="dm-text-muted mb-1 flex justify-between text-xs">
              <span>Distância:</span>
              <span className="dm-text-primary dm-font-mono">
                {travelRuler.totalDistance.toFixed(1)} unidades
              </span>
            </div>
            <div className="dm-text-muted mb-1 flex justify-between text-xs">
              <span>Velocidade efetiva:</span>
              <span className="dm-text-primary dm-font-mono">{effectiveSpeed.toFixed(1)}/h</span>
            </div>
            <div className="dm-text-primary flex justify-between text-sm font-bold">
              <span>Tempo estimado:</span>
              <span>
                {estimatedHours.toFixed(1)} h (~{travelDays.toFixed(1)} dias)
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleSaveRoute}
              disabled={travelRuler.waypoints.length < 2}
              className="dm-bg-gold dm-text-inverse dm-border-none dm-text-xs dm-font-bold hover:dm-bg-gold/90 disabled:dm-text-muted disabled:dm-bg-interactive/50 rounded px-3 py-1.5"
            >
              Salvar Rota no Mapa
            </button>
            <button
              onClick={() => {
                clearWaypoints();
                calculateTravel();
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

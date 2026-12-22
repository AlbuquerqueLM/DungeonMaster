/* ============================================================================
   DungeonMaster — CartographyCanvas (Passo 18/50)
   Engine cartográfica acelerada por GPU (PixiJS v8) com ferramentas avançadas
   de navegação, geopolítica e worldbuilding: régua multi-ponto, demarcação de
   territórios, controle de camadas, pins interativos com status de exploração
   e vínculo à Wiki de Lugares.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';
import type { Map, MapPin, MapTerritory, MapRoute, MapVertex } from '../../world-map/types';
import { useWorldMapStore } from '../../world-map/store';
import { TravelRulerTool } from './TravelRulerTool';
import { TerritoryTool } from './TerritoryTool';
import { LayerManager } from './LayerManager';
import { PinEditor } from './PinEditor';

const TILE_URL_PREFIX = (mapId: string) => `dm-media://maps/${mapId}/tiles/`;
const TERRITORY_FILL_ALPHA = 0.2;

type ActiveTool = 'none' | 'ruler' | 'territory' | 'pin';

interface CartographyCanvasProps {
  map: Map;
  className?: string;
}

export function CartographyCanvas({ map, className }: CartographyCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const tileContainerRef = useRef<PIXI.Container | null>(null);
  const markerContainerRef = useRef<PIXI.Container | null>(null);
  const territoryContainerRef = useRef<PIXI.Container | null>(null);
  const routeContainerRef = useRef<PIXI.Container | null>(null);
  const rulerContainerRef = useRef<PIXI.Container | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const tickRef = useRef<((t: PIXI.Ticker) => void) | null>(null);
  const [initialized, setInitialized] = useState(false);

  const {
    camera,
    setCamera,
    panTo,
    zoomTo,
    centerOnParty,
    fitToScreen,
    layerVisibility,
    travelRuler,
    saveMapAnnotations,
    activeMap,
  } = useWorldMapStore((s) => ({
    camera: s.camera,
    setCamera: s.setCamera,
    panTo: s.panTo,
    zoomTo: s.zoomTo,
    centerOnParty: s.centerOnParty,
    fitToScreen: s.fitToScreen,
    layerVisibility: s.layerVisibility,
    toggleLayer: s.toggleLayer,
    travelRuler: s.travelRuler,
    territoryTool: s.territoryTool,
    saveMapAnnotations: s.saveMapAnnotations,
    activeMap: s.activeMap,
  }));

  const [activeTool, setActiveTool] = useState<ActiveTool>('none');
  const [selectedPin, setSelectedPin] = useState<MapPin | null>(null);
  const [showPinEditor, setShowPinEditor] = useState(false);

  const tileMetadata = (() => {
    try {
      return JSON.parse(map.tile_metadata_json ?? 'null') as {
        cols: number;
        rows: number;
        tile_size: number;
        total_width_px: number;
        total_height_px: number;
        tile_dir: string;
      } | null;
    } catch {
      return null;
    }
  })();

  const markers: MapPin[] = (() => {
    try {
      return JSON.parse(map.markers_json);
    } catch {
      return [];
    }
  })();

  /* --------------------------------------------------------------------------
     Teclados de atalho: R = régua, T = território, P = pin
     -------------------------------------------------------------------------- */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setActiveTool(activeTool === 'ruler' ? 'none' : 'ruler');
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setActiveTool(activeTool === 'territory' ? 'none' : 'territory');
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setActiveTool(activeTool === 'pin' ? 'none' : 'pin');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTool]);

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

    const tileContainer = new PIXI.Container();
    const markerContainer = new PIXI.Container();
    const territoryContainer = new PIXI.Container();
    const routeContainer = new PIXI.Container();
    const rulerContainer = new PIXI.Container();
    app.stage.addChild(tileContainer);
    app.stage.addChild(markerContainer);
    app.stage.addChild(territoryContainer);
    app.stage.addChild(routeContainer);
    app.stage.addChild(rulerContainer);
    tileContainerRef.current = tileContainer;
    markerContainerRef.current = markerContainer;
    territoryContainerRef.current = territoryContainer;
    routeContainerRef.current = routeContainer;
    rulerContainerRef.current = rulerContainer;

    const overlay = document.createElement('div');
    overlay.className = 'dm-map-overlay absolute inset-0 pointer-events-none flex flex-col';
    const coords = document.createElement('div');
    coords.className =
      'dm-map-coords self-start ml-4 mt-2 dm-bg-obsidian/80 dm-border-subtle border rounded px-3 py-1 dm-text-xs dm-font-mono dm-text-primary';
    const scaleBar = document.createElement('div');
    scaleBar.className =
      'dm-map-scale self-end mb-4 mr-4 dm-bg-obsidian/80 dm-border-subtle border rounded px-3 py-1 dm-text-xs dm-text-primary';
    const hud = document.createElement('div');
    hud.className = 'self-start ml-4 mt-4 flex gap-2';
    const makeButton = (title: string, text: string) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className =
        'dm-bg-interactive dm-border-subtle border rounded px-3 py-1.5 dm-text-xs dm-text-primary hover:dm-text-gold transition-colors';
      b.title = title;
      b.textContent = text;
      return b;
    };
    const btnCenter = makeButton('Centralizar na Party', 'Party');
    const btnFit = makeButton('Ajustar à Tela', 'Ajustar');
    const btn100 = makeButton('Zoom 100%', '100%');
    hud.appendChild(btnCenter);
    hud.appendChild(btnFit);
    hud.appendChild(btn100);
    overlay.appendChild(coords);
    overlay.appendChild(scaleBar);
    overlay.appendChild(hud);
    containerRef.current?.appendChild(overlay);
    overlayRef.current = overlay;

    btnCenter.addEventListener('click', centerOnParty);
    btnFit.addEventListener('click', () => {
      if (tileMetadata) {
        fitToScreen(
          tileMetadata.total_width_px,
          tileMetadata.total_height_px,
          app.screen.width,
          app.screen.height
        );
      }
    });
    btn100.addEventListener('click', () => zoomTo(1));

    setInitialized(true);

    return () => {
      btnCenter.removeEventListener('click', centerOnParty);
      btnFit.removeEventListener('click', () => {
        if (tileMetadata) {
          fitToScreen(
            tileMetadata.total_width_px,
            tileMetadata.total_height_px,
            app.screen.width,
            app.screen.height
          );
        }
      });
      btn100.removeEventListener('click', () => zoomTo(1));
      app.destroy(true, { children: true });
      appRef.current = null;
      tileContainerRef.current = null;
      markerContainerRef.current = null;
      territoryContainerRef.current = null;
      routeContainerRef.current = null;
      rulerContainerRef.current = null;
      overlayRef.current = null;
      setInitialized(false);
    };
  }, [map.id, centerOnParty, fitToScreen, zoomTo, tileMetadata]);

  /* --------------------------------------------------------------------------
     Renderiza tiles com viewport culling
     -------------------------------------------------------------------------- */
  const renderTiles = useCallback(() => {
    const app = appRef.current;
    const container = tileContainerRef.current;
    if (!app || !container || !tileMetadata) return;

    const { screen } = app;
    const cam = camera;
    const tileW = tileMetadata.tile_size;
    const tileH = tileMetadata.tile_size;
    const mapW = tileMetadata.total_width_px;
    const mapH = tileMetadata.total_height_px;

    const invZoom = 1 / cam.zoom;
    const viewW = screen.width * invZoom;
    const viewH = screen.height * invZoom;
    const left = cam.x - viewW / 2;
    const top = cam.y - viewH / 2;
    const right = left + viewW;
    const bottom = top + viewH;

    const cl = Math.max(0, left);
    const ct = Math.max(0, top);
    const cr = Math.min(mapW, right);
    const cb = Math.min(mapH, bottom);

    const startCol = Math.floor(cl / tileW);
    const endCol = Math.floor((cr - 1) / tileW);
    const startRow = Math.floor(ct / tileH);
    const endRow = Math.floor((cb - 1) / tileH);

    const prefix = TILE_URL_PREFIX(map.id);
    const visible = new Set<string>();
    // Clear existing tiles
    (container.children as unknown as PIXI.Sprite[]).forEach((c) => {
      c.texture.destroy(true);
      container.removeChild(c);
    });

    // Create tiles for visible area
    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const key = `${col},${row}`;
        visible.add(key);
        const texture = PIXI.Texture.from(`${prefix}tile_${col}_${row}.webp`);
        const sprite = new PIXI.Sprite(texture);
        sprite.x = col * tileW;
        sprite.y = row * tileH;
        container.addChild(sprite);
      }
    }
  }, [camera, map.id, tileMetadata]);

  /* --------------------------------------------------------------------------
     Renderiza marcadores (pins) respeitando camadas
     -------------------------------------------------------------------------- */
  const renderMarkers = useCallback(() => {
    const app = appRef.current;
    const container = markerContainerRef.current;
    if (!app || !container) return;
    container.removeChildren();

    const showParty = layerVisibility.party;
    const showVisited = layerVisibility.visited;
    const showUnvisited = layerVisibility.unvisited;
    const showSecret = layerVisibility.secret_notes;

    const markersToShow = markers.filter((m) => {
      if (m.marker_type === 'party') return showParty;
      if (m.discovery_status === 'VISITED') return showVisited;
      if (m.discovery_status === 'UNKNOWN' && !showSecret) return false;
      return showUnvisited;
    });

    markersToShow.forEach((m) => {
      const isParty = m.marker_type === 'party';
      const pin = new PIXI.Graphics();
      const color = m.color
        ? parseInt(m.color.replace('#', ''), 16)
        : isParty
          ? 0xdc2626
          : 0x6b7280;
      const alpha = m.visible_to_players || showSecret ? 1 : 0.4;
      pin.circle(0, 0, 8).fill({ color, alpha });
      pin.circle(0, 0, 4).fill(0xffffff);
      pin.x = m.x;
      pin.y = m.y;
      pin.pivot.set(8, 8);
      pin.eventMode = 'static';
      pin.cursor = 'pointer';
      pin.on('pointerdown', () => {
        setSelectedPin(m);
        setShowPinEditor(true);
      });
      container.addChild(pin);
    });
  }, [markers, layerVisibility]);

  /* --------------------------------------------------------------------------
     Renderiza territórios (polígonos preenchidos)
     -------------------------------------------------------------------------- */
  const renderTerritories = useCallback(() => {
    const app = appRef.current;
    const container = territoryContainerRef.current;
    if (!app || !container || !layerVisibility.territories) {
      container?.removeChildren();
      return;
    }
    container.removeChildren();

    if (!activeMap) return;
    let territories: MapTerritory[] = [];
    try {
      const data = JSON.parse(activeMap.markers_json);
      if (data.territories && Array.isArray(data.territories)) {
        territories = data.territories;
      }
    } catch {
      // ignora
    }

    territories.forEach((t) => {
      if (t.vertices.length < 3) return;
      const poly = new PIXI.Graphics();
      const fillColor = t.fill_color ? parseInt(t.fill_color.replace('#', ''), 16) : 0x00ff00;
      const borderColor = t.border_color ? parseInt(t.border_color.replace('#', ''), 16) : 0x00ff00;
      const opacity = t.opacity ?? 0.2;
      poly.beginFill(fillColor, opacity * TERRITORY_FILL_ALPHA);
      poly.lineStyle(2, borderColor, 0.8);
      const v0 = t.vertices[0];
      if (!v0) return;
      poly.moveTo(v0.x, v0.y);
      for (let i = 1; i < t.vertices.length; i++) {
        const v = t.vertices[i];
        if (!v) return;
        poly.lineTo(v.x, v.y);
      }
      poly.closePath();
      container.addChild(poly);

      const cx = t.vertices.reduce((s, v) => s + v.x, 0) / t.vertices.length;
      const cy = t.vertices.reduce((s, v) => s + v.y, 0) / t.vertices.length;
      const label = new PIXI.Text(t.name, {
        fontSize: 10,
        fill: 0xffffff,
        stroke: { color: 0x000000, width: 2 },
      });
      label.x = cx;
      label.y = cy;
      label.anchor.set(0.5);
      container.addChild(label);
    });
  }, [layerVisibility.territories, activeMap]);

  /* --------------------------------------------------------------------------
     Renderiza rotas salvas (linhas)
     -------------------------------------------------------------------------- */
  const renderRoutes = useCallback(() => {
    const app = appRef.current;
    const container = routeContainerRef.current;
    if (!app || !container || !layerVisibility.routes) {
      container?.removeChildren();
      return;
    }
    container.removeChildren();

    if (!activeMap) return;
    let routes: MapRoute[] = [];
    try {
      const data = JSON.parse(activeMap.markers_json);
      if (data.saved_routes && Array.isArray(data.saved_routes)) {
        routes = data.saved_routes;
      }
    } catch {
      // ignora
    }

    routes.forEach((r) => {
      if (r.waypoints.length < 2) return;
      const line = new PIXI.Graphics();
      line.lineStyle(2, 0xa855f7, 0.6);
      const rw0 = r.waypoints[0];
      if (!rw0) return;
      line.moveTo(rw0.x, rw0.y);
      for (let i = 1; i < r.waypoints.length; i++) {
        const wp = r.waypoints[i];
        if (!wp) return;
        line.lineTo(wp.x, wp.y);
      }
      container.addChild(line);

      r.waypoints.forEach((wp) => {
        const dot = new PIXI.Graphics();
        dot.circle(0, 0, 4).fill(0xa855f7);
        dot.x = wp.x;
        dot.y = wp.y;
        container.addChild(dot);
      });
    });
  }, [layerVisibility.routes, activeMap]);

  /* --------------------------------------------------------------------------
     Renderiza régua de viagem (linhas entre waypoints ativos)
     -------------------------------------------------------------------------- */
  const renderRuler = useCallback(() => {
    const app = appRef.current;
    const container = rulerContainerRef.current;
    if (!app || !container || !travelRuler.active) {
      container?.removeChildren();
      return;
    }
    container.removeChildren();

    const { waypoints } = travelRuler;
    if (waypoints.length === 0) return;

    for (let i = 1; i < waypoints.length; i++) {
      const p1 = waypoints[i - 1];
      const p2 = waypoints[i];
      if (!p1 || !p2) continue;
      const line = new PIXI.Graphics();
      line.lineStyle(2, 0x00ff00, 0.6);
      line.moveTo(p1!.x, p1!.y);
      line.lineTo(p2!.x, p2!.y);
      container.addChild(line);
    }

    waypoints.forEach((wp) => {
      const dot = new PIXI.Graphics();
      dot.circle(0, 0, 5).fill(0xffd700);
      dot.stroke({ width: 2, color: 0x000000, alpha: 0.8 });
      dot.x = wp.x;
      dot.y = wp.y;
      dot.eventMode = 'static';
      dot.cursor = 'pointer';
      container.addChild(dot);
    });

    if (waypoints.length >= 2 && travelRuler.totalDistance > 0) {
      const last = waypoints[waypoints.length - 1];
      if (!last) return;
      const label = new PIXI.Text(`Total: ${travelRuler.totalDistance.toFixed(1)}`, {
        fontSize: 12,
        fill: 0xffd700,
        stroke: { color: 0x000000, width: 2 },
      });
      label.x = last.x + 10;
      label.y = last.y - 10;
      label.anchor.set(0.5);
      container.addChild(label);
    }
  }, [travelRuler]);

  /* --------------------------------------------------------------------------
     HUD
     -------------------------------------------------------------------------- */
  const updateHUD = useCallback(() => {
    if (!overlayRef.current) return;
    const coordsEl = overlayRef.current.querySelector('.dm-map-coords');
    const scaleEl = overlayRef.current.querySelector('.dm-map-scale');
    if (!coordsEl || !scaleEl) return;
    const cam = camera;
    let pixelsPerUnit = 10;
    let unitName = 'km';
    try {
      const sc = JSON.parse(map.scale_config_json) as {
        pixels_per_unit?: number;
        unit_name?: string;
      };
      if (sc.pixels_per_unit) pixelsPerUnit = sc.pixels_per_unit;
      if (sc.unit_name) unitName = sc.unit_name;
    } catch {
      // usa padrões
    }
    coordsEl.textContent = `X: ${Math.round(cam.x)}  Y: ${Math.round(cam.y)}  Z: ${(cam.zoom * 100).toFixed(0)}%`;
    const barMeters = 100;
    const barPx = barMeters * pixelsPerUnit * cam.zoom;
    scaleEl.textContent = `${barMeters} ${unitName} ≈ ${Math.round(barPx)}px`;
  }, [camera, map.scale_config_json]);

  /* --------------------------------------------------------------------------
     Camera suave (lerp)
     -------------------------------------------------------------------------- */
  useEffect(() => {
    const app = appRef.current;
    if (!app) return;

    const tick = () => {
      const cam = camera;
      let moved = false;

      if (Math.abs(cam.x - cam.targetX) > 0.5) {
        cam.x += (cam.targetX - cam.x) * 0.12;
        moved = true;
      }
      if (Math.abs(cam.y - cam.targetY) > 0.5) {
        cam.y += (cam.targetY - cam.y) * 0.12;
        moved = true;
      }
      if (Math.abs(cam.zoom - cam.targetZoom) > 0.005) {
        cam.zoom += (cam.targetZoom - cam.zoom) * 0.12;
        moved = true;
      }

      if (moved) {
        setCamera({ x: cam.x, y: cam.y, zoom: cam.zoom });
        app.stage.scale.set(cam.zoom, cam.zoom);
        app.stage.position.set(-cam.x * cam.zoom, -cam.y * cam.zoom);
        renderTiles();
        updateHUD();
      }
    };

    app.ticker.add(tick);
    tickRef.current = tick;
    return () => {
      app.ticker.remove(tick);
      tickRef.current = null;
    };
  }, [camera, setCamera, renderTiles, updateHUD]);

  /* --------------------------------------------------------------------------
     Input: zoom e pan
     -------------------------------------------------------------------------- */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const app = appRef.current;
      if (!app) return;
      const cam = camera;
      const zoomDelta = -e.deltaY * 0.001;
      const newZoom = Math.max(0.1, Math.min(5, cam.zoom + zoomDelta));
      const worldXBefore = cam.x + mx / cam.zoom;
      const worldYBefore = cam.y + my / cam.zoom;
      setCamera({ zoom: newZoom });
      panTo(worldXBefore - mx / newZoom, worldYBefore - my / newZoom);
      renderTiles();
      renderMarkers();
      updateHUD();
    };

    const onMouseDown = (e: MouseEvent) => {
      if (activeTool !== 'none') {
        if (activeTool === 'pin') {
          const rect = el.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          const newPin: MapPin = {
            id: crypto.randomUUID(),
            label: 'Novo Pin',
            x,
            y,
            marker_type: 'pin',
            color: '#dc2626',
            discovery_status: 'UNKNOWN',
            visible_to_players: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          setSelectedPin(newPin);
          setShowPinEditor(true);
        }
        e.preventDefault();
        return;
      }
      if (e.button !== 1 && e.button !== 2) return;
      e.preventDefault();
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      el.style.cursor = 'grabbing';
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      const app = appRef.current;
      if (!app) return;
      const cam = camera;
      panTo(cam.x - dx / cam.zoom, cam.y - dy / cam.zoom);
      renderTiles();
      renderMarkers();
      updateHUD();
    };

    const onMouseUp = () => {
      isDragging = false;
      el.style.cursor = '';
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [camera, panTo, setCamera, updateHUD, renderTiles, renderMarkers, activeTool]);

  /* --------------------------------------------------------------------------
     Atualiza renderização quando o mapa muda
     -------------------------------------------------------------------------- */
  useEffect(() => {
    if (initialized) {
      renderTiles();
      renderMarkers();
      renderTerritories();
      renderRoutes();
      renderRuler();
      updateHUD();
    }
  }, [
    map,
    initialized,
    renderTiles,
    renderMarkers,
    renderTerritories,
    renderRoutes,
    renderRuler,
    updateHUD,
    travelRuler,
  ]);

  /* --------------------------------------------------------------------------
     Handlers de salvamento de anotações
     -------------------------------------------------------------------------- */
  const handleSaveRoute = useCallback(
    (name: string, waypoints: MapVertex[], distance: number, hours: number) => {
      if (!activeMap) return;
      const newRoute: MapRoute = {
        id: crypto.randomUUID(),
        name,
        waypoints,
        transport_mode: travelRuler.transportMode,
        terrain_modifier: travelRuler.terrainModifier,
        total_distance: distance,
        estimated_travel_hours: hours,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      let existingRoutes: MapRoute[] = [];
      if (activeMap) {
        try {
          const data = JSON.parse(activeMap.markers_json);
          if (data.saved_routes && Array.isArray(data.saved_routes)) {
            existingRoutes = data.saved_routes;
          }
        } catch {
          // ignora
        }
      }

      saveMapAnnotations({
        map_id: activeMap.id,
        pins: [],
        territories: [],
        saved_routes: [...existingRoutes, newRoute],
      });
    },
    [activeMap, travelRuler.transportMode, travelRuler.terrainModifier, saveMapAnnotations]
  );

  const handleSaveTerritory = useCallback(
    (
      name: string,
      factionName: string,
      vertices: MapVertex[],
      fillColor: string,
      borderColor: string,
      opacity: number
    ) => {
      if (!activeMap) return;
      const newTerritory: MapTerritory = {
        id: crypto.randomUUID(),
        name,
        ...(factionName ? { faction_name: factionName } : {}),
        fill_color: fillColor,
        border_color: borderColor,
        opacity,
        vertices,
        visible_to_players: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      saveMapAnnotations({
        map_id: activeMap.id,
        pins: [],
        territories: [newTerritory],
        saved_routes: [],
      });
    },
    [activeMap, saveMapAnnotations]
  );

  /* --------------------------------------------------------------------------
     JSX
     -------------------------------------------------------------------------- */
  return (
    <div
      ref={containerRef}
      className={[
        'dm-bg-obsidian dm-border-subtle relative h-full w-full overflow-hidden rounded-lg border',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      {!initialized && tileMetadata ? (
        <div className="dm-bg-slate/50 absolute inset-0 flex flex-col items-center justify-center">
          <div className="dm-text-muted dm-text-sm animate-pulse">Carregando mapa...</div>
        </div>
      ) : null}
      {!tileMetadata ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-6 text-center">
            <div className="dm-text-muted dm-text-sm">Sem tiles de mapa disponíveis.</div>
            <button
              onClick={centerOnParty}
              className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary mt-3 rounded border px-3 py-1"
            >
              Centralizar na Party
            </button>
          </div>
        </div>
      ) : null}

      {layerVisibility && (
        <div className="absolute right-4 top-4 z-50">
          <LayerManager />
        </div>
      )}

      {activeTool === 'ruler' && (
        <div className="absolute left-4 top-4 z-50">
          <TravelRulerTool
            mapWidth={tileMetadata?.total_width_px || 0}
            mapHeight={tileMetadata?.total_height_px || 0}
            onWaypointsChange={() => {}}
            onSaveRoute={handleSaveRoute}
          />
        </div>
      )}
      {activeTool === 'territory' && (
        <div className="absolute left-4 top-4 z-50">
          <TerritoryTool
            mapWidth={tileMetadata?.total_width_px || 0}
            mapHeight={tileMetadata?.total_height_px || 0}
            onVerticesChange={() => {}}
            onSaveTerritory={handleSaveTerritory}
          />
        </div>
      )}
      {activeTool === 'pin' && (
        <div className="absolute left-4 top-4 z-50">
          <div className="dm-bg-obsidian dm-border-subtle rounded-lg border p-3">
            <div className="dm-text-xs dm-text-muted">Modo: Adicionar Pin</div>
            <div className="dm-text-[10px] dm-text-muted mt-1">
              Clique no mapa para adicionar um pin
            </div>
          </div>
        </div>
      )}

      {showPinEditor && selectedPin && (
        <div className="absolute left-1/2 top-4 z-50 w-96 -translate-x-1/2">
          <PinEditor
            pin={selectedPin}
            onSave={(updatedPin) => {
              if (!activeMap) return;
              let existingPins: MapPin[] = [];
              try {
                existingPins = JSON.parse(activeMap.markers_json);
              } catch {
                // ignora
              }
              const updatedPins = existingPins.map((m) =>
                m.id === updatedPin.id ? updatedPin : m
              );
              saveMapAnnotations({
                map_id: activeMap.id,
                pins: updatedPins,
                territories: [],
                saved_routes: [],
              });
              setSelectedPin(null);
              setShowPinEditor(false);
            }}
            onClose={() => {
              setSelectedPin(null);
              setShowPinEditor(false);
            }}
            availableLocations={[]}
          />
        </div>
      )}
    </div>
  );
}

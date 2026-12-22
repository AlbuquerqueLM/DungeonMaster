/* ============================================================================
   DungeonMaster — CartographyCanvas (Passo 17/50)
   Engine cartografica acelerada por GPU (PixiJS v8) para mapas de altissima
   resolucao com fatiamento em tiles, camera tactica suave, marcador da party
   e barra de escala dinamica.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';
import type { Map } from '../../world-map/types';
import { useWorldMapStore } from '../../world-map/store';

const TILE_URL_PREFIX = (mapId: string) => `dm-media://maps/${mapId}/tiles/`;

interface CartographyCanvasProps {
  map: Map;
  className?: string;
}

export function CartographyCanvas({ map, className }: CartographyCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const tileContainerRef = useRef<PIXI.Container | null>(null);
  const markerContainerRef = useRef<PIXI.Container | null>(null);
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
  } = useWorldMapStore((s) => ({
    camera: s.camera,
    setCamera: s.setCamera,
    panTo: s.panTo,
    zoomTo: s.zoomTo,
    centerOnParty: s.centerOnParty,
    fitToScreen: s.fitToScreen,
  }));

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

  const markers: Array<{
    x: number;
    y: number;
    marker_type: string;
    label: string;
  }> = (() => {
    try {
      return JSON.parse(map.markers_json);
    } catch {
      return [];
    }
  })();

  const partyMarker = markers.find((m) => m.marker_type === 'party');

  /* --------------------------------------------------------------------------
     Inicializacao do PixiJS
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
    app.stage.addChild(tileContainer);
    app.stage.addChild(markerContainer);
    tileContainerRef.current = tileContainer;
    markerContainerRef.current = markerContainer;

    const overlay = document.createElement('div');
    overlay.className =
      'dm-map-overlay absolute inset-0 pointer-events-none flex flex-col';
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
          app.screen.height,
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
            app.screen.height,
          );
        }
      });
      btn100.removeEventListener('click', () => zoomTo(1));
      app.destroy(true, { children: true });
      appRef.current = null;
      tileContainerRef.current = null;
      markerContainerRef.current = null;
      overlayRef.current = null;
      setInitialized(false);
    };
  }, [map.id, centerOnParty, fitToScreen, zoomTo]);

  /* --------------------------------------------------------------------------
     Renderizacao de tiles com viewport culling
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

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const key = `${col},${row}`;
        visible.add(key);
        let sprite = (container.children as unknown as PIXI.Sprite[]).find(
          (c) => (c as any).userData?.tileKey === key,
        ) as PIXI.Sprite | undefined;
        if (!sprite) {
          const texture = PIXI.Texture.from(
            `${prefix}tile_${col}_${row}.webp`,
          );
          sprite = new PIXI.Sprite(texture);
          sprite.x = col * tileW;
          sprite.y = row * tileH;
          (sprite as any).userData = { tileKey: key };
          container.addChild(sprite);
        }
        container.addChild(sprite);
      }
    }

    ;(container.children as unknown as PIXI.Sprite[]).forEach((c) => {
      const key = (c as any).userData?.tileKey;
      if (key && !visible.has(key)) {
        c.texture.destroy(true);
        container.removeChild(c);
      }
    });
  }, [camera, map.id, tileMetadata]);

  /* --------------------------------------------------------------------------
     Marcador da party (pin animado)
     -------------------------------------------------------------------------- */
  const renderPartyMarker = useCallback(() => {
    const app = appRef.current;
    const container = markerContainerRef.current;
    if (!app || !container) return;
    container.removeChildren();

    if (partyMarker) {
      const pin = new PIXI.Graphics();
      pin.circle(0, 0, 10).fill({ color: 0xdc2626, alpha: 0.9 });
      pin.circle(0, 0, 4).fill({ color: 0xffffff });
      pin.x = partyMarker.x;
      pin.y = partyMarker.y;
      pin.pivot.set(10, 10);
      pin.eventMode = 'static';
      pin.cursor = 'pointer';
      container.addChild(pin);

      let pulse = 0;
      const pulseAnim = () => {
        pulse += 0.05;
        const scale = 1 + Math.sin(pulse) * 0.15;
        pin.scale.set(scale);
      };
      app.ticker.add(pulseAnim);
      return () => app.ticker.remove(pulseAnim);
    }
  }, [partyMarker, map.id]);

  /* --------------------------------------------------------------------------
     Camera suave (lerp) + reprojecao de tiles
     -------------------------------------------------------------------------- */
  useEffect(() => {
    const app = appRef.current;
    if (!app) return;

    const tick = (t: PIXI.Ticker) => {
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
        renderPartyMarker();
        updateHUD();
      }
    };

    app.ticker.add(tick);
    tickRef.current = tick;
    return () => {
      app.ticker.remove(tick);
      tickRef.current = null;
    };
  }, [camera, setCamera, renderTiles, renderPartyMarker, updateHUD]);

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
      // usa padroes
    }
    coordsEl.textContent = `X: ${Math.round(cam.x)}  Y: ${Math.round(cam.y)}  Z: ${(cam.zoom * 100).toFixed(0)}%`;
    const barMeters = 100;
    const barPx = barMeters * pixelsPerUnit * cam.zoom;
    scaleEl.textContent = `${barMeters} ${unitName} ≈ ${Math.round(barPx)}px`;
  }, [camera, map.scale_config_json]);

  /* --------------------------------------------------------------------------
     Input: zoom (roda do mouse centralizada no cursor) e pan (arrastar)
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
      renderPartyMarker();
      updateHUD();
    };

    const onMouseDown = (e: MouseEvent) => {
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
      renderPartyMarker();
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
  }, [camera, panTo, setCamera, updateHUD, renderTiles, renderPartyMarker]);

  /* --------------------------------------------------------------------------
     Atualiza tiles quando o mapa muda
     -------------------------------------------------------------------------- */
  useEffect(() => {
    if (initialized) {
      renderTiles();
      renderPartyMarker();
      updateHUD();
    }
  }, [map, initialized, renderTiles, renderPartyMarker, updateHUD]);

  /* --------------------------------------------------------------------------
     JSX
     -------------------------------------------------------------------------- */
  return (
    <div
      ref={containerRef}
      className={[
        'dm-bg-obsidian dm-border-subtle border rounded-lg overflow-hidden relative w-full h-full',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      {!initialized && tileMetadata ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center dm-bg-slate/50">
          <div className="dm-text-muted dm-text-sm animate-pulse">
            Carregando mapa...
          </div>
        </div>
      ) : null}
      {!tileMetadata ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="dm-bg-elevated dm-border-subtle border rounded-lg p-6 text-center">
            <div className="dm-text-muted dm-text-sm">
              Sem tiles de mapa disponiveis.
            </div>
            <button
              onClick={centerOnParty}
              className="mt-3 dm-bg-interactive dm-border-subtle border rounded px-3 py-1 dm-text-xs dm-text-primary"
            >
              Centralizar na Party
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

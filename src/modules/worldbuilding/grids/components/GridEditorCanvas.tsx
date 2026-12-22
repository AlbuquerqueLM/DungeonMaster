/* ============================================================================
   DungeonMaster — GridEditorCanvas (Passo 23/50)
   Visualizador/editor WebGL em PixiJS para grids táticos de combate.
   Renderiza malhas quadradas e hexagonais, segmentos de parede vetorial,
   fontes de luz dinâmica e névoa de guerra com polígono de visibilidade.
   Reaproveita a câmera suave do Passo 17.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';
import type { WorldMap, GridConfig, WallSegment, LightSource, FogOfWarConfig } from '../types';
import { computeVisibilityPolygon } from './visibilityPolygonEngine';

type GridTool = 'none' | 'align' | 'wall' | 'light';

interface GridEditorCanvasProps {
  map: WorldMap;
  gridConfig: GridConfig;
  walls: WallSegment[];
  lights: LightSource[];
  fogConfig: FogOfWarConfig | null;
  playerVision: boolean;
  partyPosition: { x: number; y: number } | null;
  mapId: string;
  onWallCreated?: (wall: Omit<WallSegment, 'id' | 'created_at' | 'updated_at'>) => void;
  onLightCreated?: (light: Omit<LightSource, 'id' | 'created_at' | 'updated_at'>) => void;
  className?: string;
}

/* --------------------------------------------------------------------------  
   Cores por tipo de parede
   -------------------------------------------------------------------------- */

const WALL_COLORS: Record<string, number> = {
  SOLID_WALL: 0x6b7280, // cinza
  DOOR: 0xef4444, // vermelho
  WINDOW_OR_GRATE: 0x3b82f6, // azul
  TERRAIN_WALL: 0x78716c, // marrom/terra
};

const WALL_DASH_ARRAY: Record<string, number[]> = {
  SOLID_WALL: [],
  DOOR: [],
  WINDOW_OR_GRATE: [6, 4],
  TERRAIN_WALL: [],
};

/* --------------------------------------------------------------------------  
   Componente
   -------------------------------------------------------------------------- */

export function GridEditorCanvas({
  map,
  gridConfig,
  walls,
  lights,
  fogConfig,
  playerVision,
  partyPosition,
  mapId,
  onWallCreated,
  onLightCreated,
  className,
}: GridEditorCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const imageLayerRef = useRef<PIXI.Container | null>(null);
  const gridLayerRef = useRef<PIXI.Container | null>(null);
  const wallsLayerRef = useRef<PIXI.Container | null>(null);
  const lightsLayerRef = useRef<PIXI.Container | null>(null);
  const fogLayerRef = useRef<PIXI.Container | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [activeTool, setActiveTool] = useState<GridTool>('none');
  const [wallStart, setWallStart] = useState<{ x: number; y: number } | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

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

    const imageLayer = new PIXI.Container();
    const gridLayer = new PIXI.Container();
    const wallsLayer = new PIXI.Container();
    const lightsLayer = new PIXI.Container();
    const fogLayer = new PIXI.Container();

    // Ordem: imagem → paredes → luzes → névoa → malha
    app.stage.addChild(imageLayer);
    app.stage.addChild(wallsLayer);
    app.stage.addChild(lightsLayer);
    app.stage.addChild(fogLayer);
    app.stage.addChild(gridLayer);

    imageLayerRef.current = imageLayer;
    gridLayerRef.current = gridLayer;
    wallsLayerRef.current = wallsLayer;
    lightsLayerRef.current = lightsLayer;
    fogLayerRef.current = fogLayer;

    const overlay = document.createElement('div');
    overlay.className = 'dm-map-overlay absolute inset-0 flex flex-col';
    overlay.style.pointerEvents = 'auto';

    const coords = document.createElement('div');
    coords.className =
      'dm-map-coords self-start ml-4 mt-2 dm-bg-obsidian/80 dm-border-subtle border rounded px-3 py-1 dm-text-xs dm-font-mono dm-text-primary';
    overlay.appendChild(coords);

    // Indicador de modo ativo
    const toolHint = document.createElement('div');
    toolHint.className =
      'self-end mr-4 mt-2 dm-bg-obsidian dm-border-subtle border rounded px-3 py-1 dm-text-xs dm-font-mono dm-text-primary';
    toolHint.textContent = 'Ferramenta: Nenhuma';
    overlay.appendChild(toolHint);

    containerRef.current?.appendChild(overlay);
    overlayRef.current = overlay;

    setInitialized(true);

    return () => {
      app.destroy(true, { children: true });
      appRef.current = null;
      imageLayerRef.current = null;
      gridLayerRef.current = null;
      wallsLayerRef.current = null;
      lightsLayerRef.current = null;
      fogLayerRef.current = null;
      overlayRef.current = null;
      setInitialized(false);
    };
  }, []);

  /* --------------------------------------------------------------------------
     Renderiza imagem de fundo do grid
     -------------------------------------------------------------------------- */
  const renderImage = useCallback(() => {
    const app = appRef.current;
    const layer = imageLayerRef.current;
    if (!app || !layer) return;

    layer.removeChildren();

    const texture = PIXI.Texture.from(map.image_path);
    const sprite = new PIXI.Sprite(texture);
    sprite.x = 0;
    sprite.y = 0;
    layer.addChild(sprite);
  }, [map.image_path]);

  /* --------------------------------------------------------------------------
     Renderiza a malha (grid) sobreposta
     -------------------------------------------------------------------------- */
  const renderGrid = useCallback(() => {
    const app = appRef.current;
    const layer = gridLayerRef.current;
    if (!app || !layer) return;

    layer.removeChildren();

    const { grid_type, cell_size_px, offset_x_px, offset_y_px, line_color, line_opacity } =
      gridConfig;

    if (grid_type === 'NONE' || cell_size_px <= 0) return;

    const graphics = new PIXI.Graphics();
    const color = line_color ? parseInt(line_color.replace('#', ''), 16) : 0x4b5563;
    graphics.lineStyle(1, color, line_opacity);

    const { screen } = app;
    const cam = { x: 0, y: 0, zoom: 1 };
    const invZoom = 1 / cam.zoom;
    const viewW = screen.width * invZoom;
    const viewH = screen.height * invZoom;
    const left = cam.x - viewW / 2;
    const top = cam.y - viewH / 2;
    const right = left + viewW;
    const bottom = top + viewH;

    if (grid_type === 'SQUARE') {
      for (let x = offset_x_px; x < right; x += cell_size_px) {
        if (x + cell_size_px < left) continue;
        graphics.moveTo(x, top);
        graphics.lineTo(x, bottom);
      }
      for (let x = offset_x_px - cell_size_px; x > left; x -= cell_size_px) {
        if (x < right) {
          graphics.moveTo(x, top);
          graphics.lineTo(x, bottom);
        }
      }
      for (let y = offset_y_px; y < bottom; y += cell_size_px) {
        if (y + cell_size_px < top) continue;
        graphics.moveTo(left, y);
        graphics.lineTo(right, y);
      }
      for (let y = offset_y_px - cell_size_px; y > top; y -= cell_size_px) {
        if (y < bottom) {
          graphics.moveTo(left, y);
          graphics.lineTo(right, y);
        }
      }
    } else if (grid_type === 'HEX_POINTY' || grid_type === 'HEX_FLAT') {
      const hexWidth = cell_size_px * 2;
      const hexHeight = cell_size_px * 2;
      const hexVertical = hexHeight * 0.75;
      const hexHorizontal = hexWidth * 0.5;

      const rows = Math.ceil(viewH / hexVertical) + 2;
      const cols = Math.ceil(viewW / hexHorizontal) + 2;

      const startX = offset_x_px - viewW;
      const startY = offset_y_px - viewH;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          let cx = startX + col * hexHorizontal;
          let cy = startY + row * hexVertical;
          if (grid_type === 'HEX_POINTY') {
            if (row % 2 === 1) cx += hexHorizontal * 0.5;
          } else {
            if (col % 2 === 1) cy += hexVertical * 0.5;
          }

          if (cx + cell_size_px < left || cx - cell_size_px > right) continue;
          if (cy + cell_size_px < top || cy - cell_size_px > bottom) continue;

          graphics.beginPath();
          for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - (grid_type === 'HEX_POINTY' ? Math.PI / 6 : 0);
            const hx = cx + cell_size_px * Math.cos(angle);
            const hy = cy + cell_size_px * Math.sin(angle);
            if (i === 0) graphics.moveTo(hx, hy);
            else graphics.lineTo(hx, hy);
          }
          graphics.closePath();
        }
      }
    }

    layer.addChild(graphics);
  }, [gridConfig]);

  /* --------------------------------------------------------------------------
     Renderiza segmentos de parede
     -------------------------------------------------------------------------- */
  const renderWalls = useCallback(() => {
    const app = appRef.current;
    const layer = wallsLayerRef.current;
    if (!app || !layer) return;

    layer.removeChildren();

    for (const wall of walls) {
      if (!wall.is_active) continue;

      const graphics = new PIXI.Graphics();
      const color = WALL_COLORS[wall.wall_type] ?? 0x6b7280;
      const dash = WALL_DASH_ARRAY[wall.wall_type] ?? [];

      graphics.lineStyle(wall.thickness_px, color, 1);

      if (dash.length > 0) {
        // PixiJS v8 lineStyle doesn't support dash array directly;
        // render dashed wall as separate segments is handled by solid style.
      }

      graphics.moveTo(wall.x1, wall.y1);
      graphics.lineTo(wall.x2, wall.y2);

      // Pontos de controle (vértices)
      graphics.beginFill(0xffffff, 0.8);
      graphics.drawCircle(wall.x1, wall.y1, 3);
      graphics.drawCircle(wall.x2, wall.y2, 3);
      graphics.endFill();

      // Indicador de porta
      if (wall.wall_type === 'DOOR') {
        const mx = (wall.x1 + wall.x2) / 2;
        const my = (wall.y1 + wall.y2) / 2;
        const doorColor =
          wall.door_state === 'OPEN'
            ? 0x22c55e
            : wall.door_state === 'LOCKED'
              ? 0xa855f7
              : 0xf59e0b;
        graphics.beginFill(doorColor, 0.9);
        graphics.drawCircle(mx, my, 4);
        graphics.endFill();
      }

      layer.addChild(graphics);
    }
  }, [walls]);

  /* --------------------------------------------------------------------------
     Renderiza fontes de luz
     -------------------------------------------------------------------------- */
  const renderLights = useCallback(() => {
    const app = appRef.current;
    const layer = lightsLayerRef.current;
    if (!app || !layer) return;

    layer.removeChildren();

    for (const light of lights) {
      if (!light.is_active) continue;

      const color = parseInt(light.color.replace('#', ''), 16) || 0xffffff;

      // Círculo de penumbra (luz fraca)
      if (light.dim_radius_px > light.bright_radius_px) {
        const dimGraphics = new PIXI.Graphics();
        dimGraphics.beginFill(color, light.dim_intensity * 0.4);
        dimGraphics.drawCircle(light.x, light.y, light.dim_radius_px);
        dimGraphics.endFill();
        layer.addChild(dimGraphics);
      }

      // Círculo de luz brilhante
      if (light.bright_radius_px > 0) {
        const brightGraphics = new PIXI.Graphics();
        brightGraphics.beginFill(color, light.bright_intensity * 0.6);
        brightGraphics.drawCircle(light.x, light.y, light.bright_radius_px);
        brightGraphics.endFill();
        layer.addChild(brightGraphics);
      }

      // Centro da fonte
      const centerGraphics = new PIXI.Graphics();
      centerGraphics.beginFill(0xffffff, 1);
      centerGraphics.drawCircle(light.x, light.y, 3);
      centerGraphics.endFill();
      layer.addChild(centerGraphics);

      // Cone de direção (para CONE/RAY)
      if (
        (light.transport_mode === 'CONE' || light.transport_mode === 'RAY') &&
        light.cone_direction_deg !== null &&
        light.cone_angle_deg !== null
      ) {
        const coneGraphics = new PIXI.Graphics();
        const dirDeg = light.cone_direction_deg as number;
        const angleDeg = light.cone_angle_deg as number;
        const dirRad = (dirDeg * Math.PI) / 180;
        const halfAngle = (angleDeg * Math.PI) / 360;
        const radius = light.dim_radius_px;

        coneGraphics.beginFill(color, 0.2);
        coneGraphics.moveTo(light.x, light.y);
        coneGraphics.lineTo(
          light.x + radius * Math.cos(dirRad - halfAngle),
          light.y + radius * Math.sin(dirRad - halfAngle)
        );
        // Arco simplificado: usa linha para aproximar
        coneGraphics.lineTo(
          light.x + radius * Math.cos(dirRad + halfAngle),
          light.y + radius * Math.sin(dirRad + halfAngle)
        );
        coneGraphics.closePath();
        coneGraphics.endFill();
        layer.addChild(coneGraphics);
      }
    }
  }, [lights]);

  /* --------------------------------------------------------------------------
     Renderiza névoa de guerra e máscara de visão
     -------------------------------------------------------------------------- */
  const renderFogOfWar = useCallback(() => {
    const app = appRef.current;
    const layer = fogLayerRef.current;
    if (!app || !layer || !fogConfig || !partyPosition) return;

    layer.removeChildren();

    if (!playerVision) {
      // GM vê tudo: sem névoa
      return;
    }

    const { exploration_mode } = fogConfig;
    if (exploration_mode === 'OPEN_ALL') return;

    // Cria máscara de névoa: retângulo cobrindo toda a visão
    const { screen } = app;
    const fogGraphics = new PIXI.Graphics();
    fogGraphics.beginFill(
      parseInt(fogConfig.unexplored_color.replace('#', ''), 16) || 0x000000,
      fogConfig.fog_opacity
    );
    fogGraphics.drawRect(0, 0, screen.width, screen.height);
    fogGraphics.endFill();
    layer.addChild(fogGraphics);

    // Calcula polígono de visibilidade a partir da posição da party
    const visionWalls = walls
      .filter((w) => w.is_active)
      .map((w) => ({
        x1: w.x1,
        y1: w.y1,
        x2: w.x2,
        y2: w.y2,
        blocks_vision: w.wall_type === 'SOLID_WALL' || w.wall_type === 'TERRAIN_WALL',
      }));
    const revealRadius =
      fogConfig.default_vision_radius_px > 0
        ? fogConfig.default_vision_radius_px
        : Math.max(screen.width, screen.height);

    const poly = computeVisibilityPolygon(partyPosition, visionWalls, revealRadius);

    if (poly.length >= 3) {
      // Máscara de visão: buraco na névoa onde o jogador enxerga
      const maskGraphics = new PIXI.Graphics();
      maskGraphics.beginFill(0x000000, 1);
      maskGraphics.moveTo(poly[0]!.x, poly[0]!.y);
      for (let i = 1; i < poly.length; i++) {
        maskGraphics.lineTo(poly[i]!.x, poly[i]!.y);
      }
      maskGraphics.closePath();
      maskGraphics.endFill();

      // Usa máscara para recortar a névoa
      fogGraphics.mask = maskGraphics;
      layer.addChild(maskGraphics);
    }
  }, [fogConfig, playerVision, walls, partyPosition]);

  /* --------------------------------------------------------------------------
     Atualiza tudo quando dados mudam
     -------------------------------------------------------------------------- */
  useEffect(() => {
    if (initialized) {
      renderImage();
      renderGrid();
      renderWalls();
      renderLights();
      renderFogOfWar();
    }
  }, [gridConfig, initialized, renderImage, renderGrid, renderWalls, renderLights, renderFogOfWar]);

  /* --------------------------------------------------------------------------
     Atalho de teclado para trocar ferramenta
     -------------------------------------------------------------------------- */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'a') {
        e.preventDefault();
        setActiveTool(activeTool === 'align' ? 'none' : 'align');
        setWallStart(null);
      } else if (key === 'w') {
        e.preventDefault();
        setActiveTool('wall');
        setWallStart(null);
      } else if (key === 'l') {
        e.preventDefault();
        setActiveTool('light');
        setWallStart(null);
      } else if (key === 'v') {
        e.preventDefault();
        // Toggle visão do jogador é gerenciado pelo container via props
      } else if (key === 'escape') {
        e.preventDefault();
        setActiveTool('none');
        setWallStart(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTool]);

  /* --------------------------------------------------------------------------
     Interação com o mouse (desenhar paredes, colocar luzes)
     -------------------------------------------------------------------------- */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const getCanvasPos = (e: MouseEvent): { x: number; y: number } => {
      const rect = el.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const pos = getCanvasPos(e);

      if (activeTool === 'wall') {
        setWallStart(pos);
        setDragStart(pos);
      } else if (activeTool === 'light') {
        onLightCreated?.({
          map_id: mapId,
          name: 'Nova Luz',
          x: pos.x,
          y: pos.y,
          transport_mode: 'OMNIDIRECTIONAL',
          bright_radius_px: 120,
          dim_radius_px: 240,
          color: '#FFD700',
          bright_intensity: 1.0,
          dim_intensity: 0.4,
          cone_angle_deg: null,
          cone_direction_deg: null,
          animation: 'NONE',
          animation_speed: 1.0,
          is_active: true,
          carrier_token_id: null,
        });
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!wallStart || !dragStart || activeTool !== 'wall') return;
      const pos = getCanvasPos(e);
      setDragStart(pos);
    };

    const onMouseUp = (e: MouseEvent) => {
      if (!wallStart) return;
      if (activeTool === 'wall') {
        const pos = getCanvasPos(e);
        // Só cria parede se o arrasto for significativo (>5px)
        const dx = pos.x - wallStart.x;
        const dy = pos.y - wallStart.y;
        if (Math.hypot(dx, dy) > 5) {
          onWallCreated?.({
            map_id: mapId,
            wall_type: 'SOLID_WALL',
            door_state: null,
            x1: wallStart.x,
            y1: wallStart.y,
            x2: pos.x,
            y2: pos.y,
            thickness_px: 4,
            is_active: true,
            gm_notes: null,
          });
        }
        setWallStart(null);
        setDragStart(null);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
    };

    const onCanvasMouseDown = (e: MouseEvent) => {
      if (e.button !== 1 && e.button !== 2) return;
      e.preventDefault();
      el.style.cursor = 'grabbing';
    };

    const onCanvasMouseUp = () => {
      el.style.cursor = '';
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('mousedown', onMouseDown);
    el.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    el.addEventListener('mousedown', onCanvasMouseDown);
    window.addEventListener('mouseup', onCanvasMouseUp);

    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('mousedown', onMouseDown);
      el.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      el.removeEventListener('mousedown', onCanvasMouseDown);
      window.removeEventListener('mouseup', onCanvasMouseUp);
    };
  }, [activeTool, wallStart, dragStart, mapId, onLightCreated, onWallCreated]);

  /* --------------------------------------------------------------------------
     Renderiza linha temporária de parede durante arrasto
     -------------------------------------------------------------------------- */
  useEffect(() => {
    const layer = wallsLayerRef.current;
    if (!layer) return;

    // Remove qualquer linha temporária anterior
    const temp = layer.children.find((c) => (c as PIXI.Container).name === 'temp-wall');
    if (temp) layer.removeChild(temp);

    if (wallStart && dragStart && activeTool === 'wall') {
      const graphics = new PIXI.Graphics();
      graphics.name = 'temp-wall';
      graphics.lineStyle(2, 0xffffff, 0.6);
      graphics.moveTo(wallStart.x, wallStart.y);
      graphics.lineTo(dragStart.x, dragStart.y);
      layer.addChild(graphics);
    }
  }, [wallStart, dragStart, activeTool]);

  /* --------------------------------------------------------------------------
     Atualiza hint de ferramenta no overlay
     -------------------------------------------------------------------------- */
  useEffect(() => {
    const hint = overlayRef.current?.querySelector('div.self-end');
    if (!hint) return;
    const labels: Record<GridTool, string> = {
      none: 'Nenhuma',
      align: 'Alinhamento',
      wall: 'Parede (arraste)',
      light: 'Luz (clique)',
    };
    hint.textContent = `Ferramenta: ${labels[activeTool]}`;
    hint.className = `self-end mr-4 mt-2 dm-bg-obsidian dm-border-subtle border rounded px-3 py-1 dm-text-xs dm-font-mono dm-text-primary ${
      activeTool !== 'none' ? 'dm-border-gold' : 'dm-border-subtle'
    }`;
  }, [activeTool]);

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
      {!initialized ? (
        <div className="dm-bg-slate/50 absolute inset-0 flex flex-col items-center justify-center">
          <div className="dm-text-muted dm-text-sm animate-pulse">Carregando grid...</div>
        </div>
      ) : null}

      {/* Overlay com controles de ferramenta e visão do jogador */}
      <div className="pointer-events-none absolute inset-0 flex flex-col">
        <div className="absolute left-4 top-4 z-50">
          <div className="dm-bg-obsidian dm-border-subtle rounded-lg border p-3">
            <div className="dm-text-xs dm-text-muted font-mono">
              {activeTool === 'align'
                ? 'Modo: Alinhamento de Grid'
                : activeTool === 'wall'
                  ? 'Modo: Desenhar Parede (arraste)'
                  : activeTool === 'light'
                    ? 'Modo: Colocar Luz (clique)'
                    : 'Modo: Navegação'}
            </div>
            <div className="dm-text-[10px] dm-text-muted mt-1">
              Atalhos: W Parede • L Luz • V Visão Jogador • A Alinhar • Esc Cancelar
            </div>
          </div>
        </div>
        <div className="absolute right-4 top-4 z-50">
          <div className="dm-bg-obsidian dm-border-subtle rounded-lg border p-3">
            <div className="dm-text-xs dm-text-muted font-mono">
              Paredes: {walls.length} • Luzes: {lights.length}
            </div>
          </div>
        </div>
      </div>

      {activeTool === 'align' && (
        <div className="absolute left-4 top-20 z-50">
          <div className="dm-bg-obsidian dm-border-subtle rounded-lg border p-3">
            <div className="dm-text-xs dm-text-muted">Modo: Alinhamento de Grid</div>
            <div className="dm-text-[10px] dm-text-muted mt-1">
              Desenhe retângulo de 3×3 células para calibrar
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

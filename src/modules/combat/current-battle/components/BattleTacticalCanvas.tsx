/* ============================================================================
   DungeonMaster — BattleTacticalCanvas (Passo 26/50)
   Arena WebGL de 60 FPS estruturada em 7 camadas hierarquicas (PIXI.Container
   ordenados por zIndex) para o tabuleiro tático interativo da batalha ativa.
   Reaproveita o motor de Raycasting 2D do Passo 23/50.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';
import type { WorldMap, GridConfig, FogOfWarConfig } from '../../../worldbuilding/grids/types';
import type { Combatant, CombatantFaction, GridPosition } from '../types';
import {
  computeVisibilityPolygon,
  toVisionWalls,
} from '../../../worldbuilding/grids/components/visibilityPolygonEngine';

interface BattleTacticalCanvasProps {
  map: WorldMap;
  gridConfig: GridConfig;
  combatants: Combatant[];
  selectedCombatantId: string | null;
  walls: Array<{ x1: number; y1: number; x2: number; y2: number; blocks_vision: boolean }>;
  lights: Array<{
    x: number;
    y: number;
    bright_radius_px: number;
    dim_radius_px: number;
    color: string;
    bright_intensity: number;
    dim_intensity: number;
  }>;
  fogConfig: FogOfWarConfig | null;
  playerVision: boolean;
  onCombatantMoved: (combatantId: string, x: number, y: number) => void;
  className?: string;
}

/* --------------------------------------------------------------------------  
   Cores por facção
   -------------------------------------------------------------------------- */

const FACTION_COLORS: Record<CombatantFaction, number> = {
  PARTY: 0xd4af37, // Dourado
  ALLY: 0x4a90e2, // Azul
  ENEMY: 0xdc2626, // Carmesim
  NEUTRAL: 0xd97706, // Âmbar
};

/* --------------------------------------------------------------------------  
   Componente
   -------------------------------------------------------------------------- */

export function BattleTacticalCanvas({
  map,
  gridConfig,
  combatants,
  selectedCombatantId,
  walls,
  lights,
  fogConfig,
  playerVision,
  onCombatantMoved,
  className,
}: BattleTacticalCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const bgLayerRef = useRef<PIXI.Container | null>(null); // Layer 1: MapBackgroundLayer
  const gridLayerRef = useRef<PIXI.Container | null>(null); // Layer 2: GridLinesLayer
  const sceneryLayerRef = useRef<PIXI.Container | null>(null); // Layer 3: SceneryObjectsLayer
  const areaEffectsLayerRef = useRef<PIXI.Container | null>(null); // Layer 4: AreaEffectsLayer
  const tokensLayerRef = useRef<PIXI.Container | null>(null); // Layer 5: TokensLayer
  const fogLayerRef = useRef<PIXI.Container | null>(null); // Layer 6: FogOfWarAndLightingLayer
  const overlayLayerRef = useRef<PIXI.Container | null>(null); // Layer 7: TacticalOverlayLayer
  const [initialized, setInitialized] = useState(false);
  const [dragCombatant, setDragCombatant] = useState<{
    combatant: Combatant;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const [rulerStart, setRulerStart] = useState<GridPosition | null>(null);
  const [rulerEnd, setRulerEnd] = useState<GridPosition | null>(null);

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

    // 7 camadas em ordem zIndex
    const bgLayer = new PIXI.Container();
    bgLayer.zIndex = 1;
    const gridLayer = new PIXI.Container();
    gridLayer.zIndex = 2;
    const sceneryLayer = new PIXI.Container();
    sceneryLayer.zIndex = 3;
    const areaEffectsLayer = new PIXI.Container();
    areaEffectsLayer.zIndex = 4;
    const tokensLayer = new PIXI.Container();
    tokensLayer.zIndex = 5;
    const fogLayer = new PIXI.Container();
    fogLayer.zIndex = 6;
    const overlayLayer = new PIXI.Container();
    overlayLayer.zIndex = 7;

    app.stage.addChild(bgLayer);
    app.stage.addChild(gridLayer);
    app.stage.addChild(sceneryLayer);
    app.stage.addChild(areaEffectsLayer);
    app.stage.addChild(tokensLayer);
    app.stage.addChild(fogLayer);
    app.stage.addChild(overlayLayer);

    bgLayerRef.current = bgLayer;
    gridLayerRef.current = gridLayer;
    sceneryLayerRef.current = sceneryLayer;
    areaEffectsLayerRef.current = areaEffectsLayer;
    tokensLayerRef.current = tokensLayer;
    fogLayerRef.current = fogLayer;
    overlayLayerRef.current = overlayLayer;

    setInitialized(true);

    return () => {
      app.destroy(true, { children: true });
      appRef.current = null;
      bgLayerRef.current = null;
      gridLayerRef.current = null;
      sceneryLayerRef.current = null;
      areaEffectsLayerRef.current = null;
      tokensLayerRef.current = null;
      fogLayerRef.current = null;
      overlayLayerRef.current = null;
      setInitialized(false);
    };
  }, []);

  /* --------------------------------------------------------------------------
     Layer 1: Imagem de fundo do grid
     -------------------------------------------------------------------------- */
  const renderBackground = useCallback(() => {
    const app = appRef.current;
    const layer = bgLayerRef.current;
    if (!app || !layer) return;

    layer.removeChildren();

    const texture = PIXI.Texture.from(map.image_path);
    const sprite = new PIXI.Sprite(texture);
    sprite.x = 0;
    sprite.y = 0;
    layer.addChild(sprite);
  }, [map.image_path]);

  /* --------------------------------------------------------------------------
     Layer 2: Malha (grid) sobreposta
     -------------------------------------------------------------------------- */
  const renderGridLines = useCallback(() => {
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
     Layer 3: Objetos de cenário (placeholder — seria alimentado por assets)
     -------------------------------------------------------------------------- */
  const renderScenery = useCallback(() => {
    const layer = sceneryLayerRef.current;
    if (!layer) return;
    layer.removeChildren();
    // Objetos de cenário viriam de um mapa de ativos colocados no grid
    // Por enquanto, camada vazia pronta para expansão
  }, []);

  /* --------------------------------------------------------------------------
     Layer 4: Efeitos de área (magias, zonas, auras)
     -------------------------------------------------------------------------- */
  const renderAreaEffects = useCallback(() => {
    const layer = areaEffectsLayerRef.current;
    if (!layer) return;
    layer.removeChildren();
    // Efeitos de área viriam de uma lista de efeitos ativos
    // Por enquanto, camada vazia pronta para expansão
  }, []);

  /* --------------------------------------------------------------------------
     Layer 5: Tokens de combatentes
     -------------------------------------------------------------------------- */
  const renderTokens = useCallback(() => {
    const app = appRef.current;
    const layer = tokensLayerRef.current;
    if (!app || !layer) return;

    layer.removeChildren();

    const { cell_size_px, offset_x_px, offset_y_px } = gridConfig;

    for (const combatant of combatants) {
      if (!combatant.is_alive) continue;

      const container = new PIXI.Container();

      // Posição centralizada na célula do grid
      const cellSize = cell_size_px;
      const halfCell = cellSize / 2;
      const cx = combatant.grid_x * cellSize + offset_x_px + halfCell * combatant.width_cells;
      const cy = combatant.grid_y * cellSize + offset_y_px + halfCell * combatant.height_cells;

      container.x = cx;
      container.y = cy;
      container.interactive = true;
      container.cursor = 'pointer';
      container.name = `token-${combatant.id}`;

      // Anel de identificação de facção
      const ringRadius =
        (Math.max(combatant.width_cells, combatant.height_cells) * cellSize) / 2 + 4;
      const factionColor = FACTION_COLORS[combatant.faction] ?? 0xffffff;
      const isSelected = combatant.id === selectedCombatantId;

      const ringGraphics = new PIXI.Graphics();
      ringGraphics.lineStyle(3, factionColor, isSelected ? 1 : 0.7);
      ringGraphics.drawCircle(0, 0, ringRadius);
      ringGraphics.endFill();
      container.addChild(ringGraphics);

      // Destaque luminoso animado para turno ativo (placeholder — seria controlado por iniciativa)
      if (isSelected) {
        const glowGraphics = new PIXI.Graphics();
        glowGraphics.lineStyle(2, 0xffd700, 0.6);
        glowGraphics.drawCircle(0, 0, ringRadius + 3);
        glowGraphics.endFill();
        container.addChild(glowGraphics);
      }

      // Token (círculo com cor da facção se não houver imagem)
      const tokenGraphics = new PIXI.Graphics();
      const tokenRadius =
        (Math.min(combatant.width_cells, combatant.height_cells) * cellSize) / 2 - 2;
      tokenGraphics.beginFill(factionColor, 0.8);
      tokenGraphics.drawCircle(0, 0, tokenRadius);
      tokenGraphics.endFill();

      // Borda do token
      tokenGraphics.lineStyle(2, 0x000000, 0.5);
      tokenGraphics.drawCircle(0, 0, tokenRadius);
      container.addChild(tokenGraphics);

      // Mini-barra de PV na base do token
      if (combatant.max_hp > 0) {
        const hpRatio = Math.max(0, Math.min(1, combatant.hp / combatant.max_hp));
        const barWidth = tokenRadius * 1.5;
        const barHeight = 4;

        // Fundo da barra
        const hpBg = new PIXI.Graphics();
        hpBg.beginFill(0x000000, 0.5);
        hpBg.drawRect(-barWidth / 2, tokenRadius + 6, barWidth, barHeight);
        hpBg.endFill();
        container.addChild(hpBg);

        // Barra de PV
        const hpBar = new PIXI.Graphics();
        const hpColor = hpRatio > 0.5 ? 0x22c55e : hpRatio > 0.25 ? 0xeab308 : 0xef4444;
        hpBar.beginFill(hpColor, 0.9);
        hpBar.drawRect(-barWidth / 2, tokenRadius + 6, barWidth * hpRatio, barHeight);
        hpBar.endFill();
        container.addChild(hpBar);
      }

      // Rótulo do nome
      const textStyle = new PIXI.TextStyle({
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 10,
        fill: 0xffffff,
        stroke: 0x000000,
      });
      const nameText = new PIXI.Text(combatant.name, textStyle);
      nameText.anchor.set(0.5);
      nameText.y = -(ringRadius + 12);
      container.addChild(nameText);

      // Badges de condições ativas
      if (combatant.conditions && combatant.conditions.length > 0) {
        const badgeSize = 14;
        const badgeOffsetX = -((Math.min(combatant.conditions.length, 4) - 1) * badgeSize) / 2;
        combatant.conditions.slice(0, 4).forEach((condition, idx) => {
          const badgeGraphics = new PIXI.Graphics();
          const badgeColor = parseInt(condition.color_hex.replace('#', ''), 16) || 0x6b7280;
          badgeGraphics.beginFill(badgeColor, 0.9);
          badgeGraphics.lineStyle(1, 0xffffff, 0.8);
          badgeGraphics.drawCircle(
            badgeOffsetX + idx * badgeSize,
            -(ringRadius + 6),
            badgeSize / 2
          );
          badgeGraphics.endFill();
          container.addChild(badgeGraphics);

          // Ícone da condição (simplificado como letra inicial)
          const badgeText = new PIXI.Text(
            condition.icon_name?.charAt(0)?.toUpperCase() || '?',
            new PIXI.TextStyle({
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 8,
              fill: 0xffffff,
              fontWeight: 'bold',
            })
          );
          badgeText.anchor.set(0.5);
          badgeText.x = badgeOffsetX + idx * badgeSize;
          badgeText.y = -(ringRadius + 6);
          container.addChild(badgeText);
        });
      }

      // Eventos de interação
      container.on('pointerdown', (e: PIXI.FederatedEvent) => {
        e.stopPropagation();
        if (dragCombatant) return;
        // Seleção simples (clique)
        // O arrasto é tratado pelo mouseMove/mouseUp abaixo
      });

      container.on('pointerover', () => {
        container.scale.set(1.05);
      });

      container.on('pointerout', () => {
        container.scale.set(1.0);
      });

      layer.addChild(container);
    }
  }, [combatants, selectedCombatantId, gridConfig, dragCombatant]);

  /* --------------------------------------------------------------------------
     Layer 6: Fog of War e Iluminação
     -------------------------------------------------------------------------- */
  const renderFogOfWar = useCallback(() => {
    const app = appRef.current;
    const layer = fogLayerRef.current;
    if (!app || !layer || !fogConfig) return;

    layer.removeChildren();

    if (!playerVision) {
      // GM vê tudo: sem névoa
      return;
    }

    const { exploration_mode } = fogConfig;
    if (exploration_mode === 'OPEN_ALL') return;

    const { screen } = app;

    // Camada de névoa não explorada
    const fogGraphics = new PIXI.Graphics();
    fogGraphics.beginFill(
      parseInt(fogConfig.unexplored_color?.replace('#', '') || '000000', 16) || 0x000000,
      fogConfig.fog_opacity ?? 0.85
    );
    fogGraphics.drawRect(0, 0, screen.width, screen.height);
    fogGraphics.endFill();
    layer.addChild(fogGraphics);

    // Calcula união dos polígonos de visão dos tokens da Party + fontes de luz
    const partyCombatants = combatants.filter((c) => c.faction === 'PARTY' || c.faction === 'ALLY');

    const visionWalls = toVisionWalls(walls);
    const revealRadius =
      fogConfig.default_vision_radius_px > 0
        ? fogConfig.default_vision_radius_px
        : Math.max(screen.width, screen.height);

    // Para cada fonte de visão (tokens party + luzes), calcula polígono de visibilidade
    const visionSources: Array<{ x: number; y: number; radius: number }> = [];

    partyCombatants.forEach((c) => {
      const { cell_size_px, offset_x_px, offset_y_px } = gridConfig;
      const cx = c.grid_x * cell_size_px + offset_x_px + (c.width_cells * cell_size_px) / 2;
      const cy = c.grid_y * cell_size_px + offset_y_px + (c.height_cells * cell_size_px) / 2;
      visionSources.push({ x: cx, y: cy, radius: revealRadius });
    });

    lights.forEach((l) => {
      visionSources.push({ x: l.x, y: l.y, radius: l.dim_radius_px });
    });

    // Combina máscaras de visão
    const combinedMask = new PIXI.Graphics();
    combinedMask.beginFill(0x000000, 1);

    let first = true;
    for (const source of visionSources) {
      const poly = computeVisibilityPolygon(
        { x: source.x, y: source.y },
        visionWalls,
        source.radius
      );

      if (poly.length >= 3) {
        const p0 = poly[0];
        if (!p0) continue;
        if (first) {
          combinedMask.moveTo(p0.x, p0.y);
          first = false;
        } else {
          combinedMask.lineTo(p0.x, p0.y);
        }
        for (let i = 1; i < poly.length; i++) {
          const pi = poly[i];
          if (!pi) continue;
          combinedMask.lineTo(pi.x, pi.y);
        }
        combinedMask.lineTo(p0.x, p0.y);
      }
    }

    if (!first) {
      combinedMask.endFill();
      fogGraphics.mask = combinedMask;
      layer.addChild(combinedMask);
    }
  }, [fogConfig, playerVision, combatants, walls, lights, gridConfig]);

  /* --------------------------------------------------------------------------
     Layer 7: Overlay tático (régua, arrasto, seleção)
     -------------------------------------------------------------------------- */
  const renderOverlay = useCallback(() => {
    const app = appRef.current;
    const layer = overlayLayerRef.current;
    if (!app || !layer) return;

    layer.removeChildren();

    const { cell_size_px } = gridConfig;

    // Linha de arrasto do token selecionado
    if (dragCombatant) {
      const dragGraphics = new PIXI.Graphics();
      dragGraphics.lineStyle(2, 0xffffff, 0.6);
      dragGraphics.moveTo(dragCombatant.startX, dragCombatant.startY);
      dragGraphics.lineTo(dragCombatant.offsetX, dragCombatant.offsetY);
      layer.addChild(dragGraphics);
    }

    // Régua de medição
    if (rulerStart && rulerEnd) {
      const rulerGraphics = new PIXI.Graphics();
      rulerGraphics.lineStyle(2, 0xffd700, 0.8);
      rulerGraphics.moveTo(
        rulerStart.x * cell_size_px + cell_size_px / 2,
        rulerStart.y * cell_size_px + cell_size_px / 2
      );
      rulerGraphics.lineTo(
        rulerEnd.x * cell_size_px + cell_size_px / 2,
        rulerEnd.y * cell_size_px + cell_size_px / 2
      );
      layer.addChild(rulerGraphics);
    }
  }, [dragCombatant, rulerStart, rulerEnd, gridConfig]);

  /* --------------------------------------------------------------------------
     Atualiza todas as camadas quando dados mudam
     -------------------------------------------------------------------------- */
  useEffect(() => {
    if (initialized) {
      renderBackground();
      renderGridLines();
      renderScenery();
      renderAreaEffects();
      renderTokens();
      renderFogOfWar();
      renderOverlay();
    }
  }, [
    gridConfig,
    initialized,
    renderBackground,
    renderGridLines,
    renderScenery,
    renderAreaEffects,
    renderTokens,
    renderFogOfWar,
    renderOverlay,
    combatants,
    selectedCombatantId,
    fogConfig,
    playerVision,
    walls,
    lights,
    dragCombatant,
    rulerStart,
    rulerEnd,
  ]);

  /* --------------------------------------------------------------------------
     Interação: arrasto de token com snap-to-grid e régua de deslocamento
     -------------------------------------------------------------------------- */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const getGridPos = (clientX: number, clientY: number): GridPosition => {
      const rect = el.getBoundingClientRect();
      const cx = clientX - rect.left;
      const cy = clientY - rect.top;
      const { cell_size_px, offset_x_px, offset_y_px, grid_type } = gridConfig;

      if (grid_type === 'SQUARE') {
        const gx = Math.round((cx - offset_x_px) / cell_size_px);
        const gy = Math.round((cy - offset_y_px) / cell_size_px);
        return { x: gx, y: gy };
      } else {
        // Para hex, aproximação simples
        const gx = Math.round((cx - offset_x_px) / cell_size_px);
        const gy = Math.round((cy - offset_y_px) / cell_size_px);
        return { x: gx, y: gy };
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      // Verifica se clicou em um token
      const clickedCombatant = combatants.find((c) => {
        const { cell_size_px, offset_x_px, offset_y_px } = gridConfig;
        const tokenX = c.grid_x * cell_size_px + offset_x_px + (c.width_cells * cell_size_px) / 2;
        const tokenY = c.grid_y * cell_size_px + offset_y_px + (c.height_cells * cell_size_px) / 2;
        const radius = (Math.max(c.width_cells, c.height_cells) * cell_size_px) / 2 + 8;
        return Math.hypot(cx - tokenX, cy - tokenY) < radius;
      });

      if (clickedCombatant) {
        setDragCombatant({
          combatant: clickedCombatant,
          startX: cx,
          startY: cy,
          offsetX: cx,
          offsetY: cy,
        });
      } else {
        // Clique no vazio: inicia régua (se ferramenta de régua ativa)
        setRulerStart(getGridPos(cx, cy));
        setRulerEnd(getGridPos(cx, cy));
        setDragCombatant(null);
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      if (dragCombatant) {
        setDragCombatant((prev) => (prev ? { ...prev, offsetX: cx, offsetY: cy } : null));
      } else if (rulerStart) {
        setRulerEnd(getGridPos(cx, cy));
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button !== 0) return;

      if (dragCombatant) {
        const rect = el.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        const gridPos = getGridPos(cx, cy);

        // Só move se houve deslocamento significativo
        if (
          Math.abs(gridPos.x - dragCombatant.combatant.grid_x) > 0 ||
          Math.abs(gridPos.y - dragCombatant.combatant.grid_y) > 0
        ) {
          onCombatantMoved(dragCombatant.combatant.id, gridPos.x, gridPos.y);
        }
        setDragCombatant(null);
      } else if (rulerStart && rulerEnd) {
        // Régua concluída — medição pode ser usada por ferramentas futuras
      }

      setRulerStart(null);
      setRulerEnd(null);
    };

    const onWindowMouseUp = () => {
      if (dragCombatant) {
        setDragCombatant(null);
      }
      setRulerStart(null);
      setRulerEnd(null);
    };

    el.addEventListener('mousedown', onMouseDown);
    el.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      el.removeEventListener('mousedown', onMouseDown);
      el.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
    };
  }, [combatants, gridConfig, dragCombatant, rulerStart, rulerEnd, onCombatantMoved]);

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
          <div className="dm-text-muted dm-text-sm animate-pulse">
            Carregando tabuleiro tático...
          </div>
        </div>
      ) : null}
    </div>
  );
}

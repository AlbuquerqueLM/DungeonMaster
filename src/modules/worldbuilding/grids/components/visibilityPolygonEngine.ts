/* ============================================================================
   DungeonMaster — Motor de Visibilidade 2D (Passo 23/50 + 44/50)
   Varredura angular com interseção raio-segmento para cálculo de polígono
   de visão / iluminação dinâmica sobre paredes vetoriais.
   Determinístico: mesmos inputs produzem mesmos outputs.
   Otimizações do Passo 44/50:
   - SpatialGridHash para redução de O(N) para próximo de O(1) por raio.
   - VisibilityEngine com dirty flag: recalcula apenas quando paredes/luzes mudam.
   ============================================================================ */

/* --------------------------------------------------------------------------  
   Tipos
   -------------------------------------------------------------------------- */

export interface Point {
  x: number;
  y: number;
}

export interface VisionWall {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  blocks_vision: boolean;
}

/* --------------------------------------------------------------------------  
   Constantes
   -------------------------------------------------------------------------- */

const EPS = 1e-4;
const TAU = Math.PI * 2;

import { SpatialGridHash } from './spatialGridHash';

/* --------------------------------------------------------------------------  
   Utilitários matemáticos
   -------------------------------------------------------------------------- */

/** Normaliza um ângulo para o intervalo [0, 2π). */
function normalizeAngle(a: number): number {
  let r = ((a % TAU) + TAU) % TAU;
  if (r < 0) r += TAU;
  return r;
}

/** Distância ao quadrado entre dois pontos. */
function dist2(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/* --------------------------------------------------------------------------  
   Interseção raio-segmento
   -------------------------------------------------------------------------- */

/**
 * Testa interseção entre um raio (origem + direção unitária) e um segmento de reta.
 * Retorna o ponto de interseção e a distância (t) ao longo do raio, ou null se não houver.
 */
export function raySegmentIntersection(
  origin: Point,
  dir: Point, // unitário
  seg: VisionWall
): { point: Point; t: number } | null {
  const { x1, y1, x2, y2 } = seg;
  const sx = x2 - x1;
  const sy = y2 - y1;
  const rx = dir.x;
  const ry = dir.y;

  const den = sx * ry - rx * sy;
  if (Math.abs(den) < EPS) return null; // paralelo ou colinear

  // t = parâmetro no segmento [0,1]; u = distância ao longo do raio (>= 0)
  const t = (rx * (y1 - origin.y) - ry * (x1 - origin.x)) / den;
  const u = (sx * (y1 - origin.y) - (x1 - origin.x) * sy) / den;

  if (t < -EPS || t > 1 + EPS) return null; // interseção fora do segmento
  if (u < -EPS) return null; // atrás da origem

  return {
    point: { x: origin.x + rx * Math.max(0, u), y: origin.y + ry * Math.max(0, u) },
    t: Math.max(0, u),
  };
}

/* --------------------------------------------------------------------------  
   Polígono de visibilidade (varredura angular)
   -------------------------------------------------------------------------- */

/**
 * Calcula o polígono de visibilidade a partir de um ponto fonte.
 *
 * Algoritmo: varredura angular. Para cada ângulo crítico (extremidades das
 * paredes com desvio ±EPS), dispara um raio e encontra a interseção mais
 * próxima com qualquer parede. Se nenhuma parede for atingida, o raio
 * alcança o raio máximo.
 *
 * @param source — ponto de origem da visão (x, y em pixels).
 * @param walls — segmentos de parede que bloqueiam visão.
 * @param maxRadius — alcance máximo da visão em pixels.
 * @param startAngle — ângulo inicial da varredura (radianos, default 0).
 * @param endAngle — ângulo final da varredura (radianos, default 2π).
 * @returns Array de pontos do polígono de visibilidade (sem fechar, sem repetir primeiro no final).
 */
export function computeVisibilityPolygon(
  source: Point,
  walls: VisionWall[],
  maxRadius: number,
  startAngle = 0,
  endAngle = TAU
): Point[] {
  if (maxRadius <= 0) return [];

  const visionWalls = walls.filter((w) => w.blocks_vision);
  if (visionWalls.length === 0) {
    // Sem paredes: retorna um polígono circular aproximado no raio máximo.
    const steps = 64;
    const poly: Point[] = [];
    const angleStep = (endAngle - startAngle) / steps;
    for (let i = 0; i <= steps; i++) {
      const ang = startAngle + angleStep * i;
      poly.push({
        x: source.x + Math.cos(ang) * maxRadius,
        y: source.y + Math.sin(ang) * maxRadius,
      });
    }
    return poly;
  }

  // Coleta ângulos críticos (extremidades das paredes) com desvio ±EPS.
  const angles = new Set<number>();
  const add = (a: number) => {
    const ang = normalizeAngle(a);
    if (ang >= startAngle - EPS && ang <= endAngle + EPS) angles.add(ang);
  };

  for (const w of visionWalls) {
    for (const p of [
      { x: w.x1, y: w.y1 },
      { x: w.x2, y: w.y2 },
    ]) {
      const a = Math.atan2(p.y - source.y, p.x - source.x);
      add(a - EPS);
      add(a);
      add(a + EPS);
    }
  }

  const sorted = Array.from(angles).sort((a, b) => a - b);
  const polygon: Point[] = [];

  for (const ang of sorted) {
    const dir = { x: Math.cos(ang), y: Math.sin(ang) };
    let nearest: { point: Point; t: number } | null = null;

    for (const w of visionWalls) {
      const hit = raySegmentIntersection(source, dir, w);
      if (hit && (nearest === null || hit.t < nearest.t)) nearest = hit;
    }

    const hitPoint = nearest
      ? nearest.point
      : { x: source.x + dir.x * maxRadius, y: source.y + dir.y * maxRadius };

    // Evita vértices duplicados consecutivos.
    const last = polygon[polygon.length - 1];
    if (!last || dist2(last, hitPoint) > EPS * EPS) polygon.push(hitPoint);
  }

  return polygon;
}

/* --------------------------------------------------------------------------  
   Teste de visibilidade de ponto
   -------------------------------------------------------------------------- */

/**
 * Testa se um ponto-alvo é visível a partir da fonte, ou seja, se não há
 * parede bloqueando o segmento entre eles dentro do raio máximo.
 */
export function isPointVisible(
  source: Point,
  target: Point,
  walls: VisionWall[],
  maxRadius: number
): boolean {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const d = Math.hypot(dx, dy);

  if (d === 0) return true;
  if (d > maxRadius) return false;

  const dir = { x: dx / d, y: dy / d };
  const visionWalls = walls.filter((w) => w.blocks_vision);

  for (const w of visionWalls) {
    const hit = raySegmentIntersection(source, dir, w);
    if (hit && hit.t < d - EPS) return false;
  }

  return true;
}

/* --------------------------------------------------------------------------  
   Conversão e máscara de células (grade quadrada)
   -------------------------------------------------------------------------- */

/**
 * Converte WallSegment[] do formato do backend para o formato leve do engine.
 */
export function toVisionWalls(
  walls: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    blocks_vision: boolean;
  }>
): VisionWall[] {
  return walls.map((w) => ({
    x1: w.x1,
    y1: w.y1,
    x2: w.x2,
    y2: w.y2,
    blocks_vision: w.blocks_vision,
  }));
}

/**
 * Testa se um ponto está dentro de um polígono (ray casting).
 */
function pointInPolygon(p: Point, poly: Point[]): boolean {
  if (poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const pi = poly[i];
    const pj = poly[j];
    if (!pi || !pj) continue;
    const xi = pi.x;
    const yi = pi.y;
    const xj = pj.x;
    const yj = pj.y;
    if (yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Gera IDs de células reveladas (grade quadrada) com base no polígono de visão.
 * O ID de cada célula é "col,row" (base 0).
 *
 * @param source — ponto de origem da visão.
 * @param walls — paredes que bloqueiam visão.
 * @param cellSize — tamanho da célula em pixels.
 * @param cols — número de colunas da grade.
 * @param rows — número de linhas da grade.
 * @param revealRadius — raio de revelação em pixels.
 * @returns Array de strings "col,row" das células reveladas.
 */
export function computeRevealedCells(
  source: Point,
  walls: VisionWall[],
  cellSize: number,
  cols: number,
  rows: number,
  revealRadius: number
): string[] {
  const poly = computeVisibilityPolygon(source, walls, revealRadius);
  const revealed: string[] = [];
  const radius2 = revealRadius * revealRadius;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = c * cellSize + cellSize / 2;
      const cy = r * cellSize + cellSize / 2;
      if (dist2(source, { x: cx, y: cy }) > radius2) continue;
      if (pointInPolygon({ x: cx, y: cy }, poly)) revealed.push(`${c},${r}`);
    }
  }

  return revealed;
}

/* --------------------------------------------------------------------------  
   VisibilityEngine — Motor com Dirty Flag e Spatial Grid Hash (Passo 44/50)
   Wrapper que adiciona memoização e indexação espacial ao motor de visibilidade.
   Recalcula apenas quando paredes ou luzes mudam, nunca a cada frame ocioso.
   -------------------------------------------------------------------------- */

export interface VisibilityEngineConfig {
  cellSize?: number;
  maxRadius?: number;
}

export const DEFAULT_VISIBILITY_ENGINE_CONFIG: VisibilityEngineConfig = {
  cellSize: 256,
  maxRadius: 2000,
};

/**
 * Motor de visibilidade com dirty flag e SpatialGridHash.
 *
 * Uso:
 *   const engine = new VisibilityEngine(walls, maxRadius);
 *   const poly = engine.computeVisibility(source); // Cache hit se paredes não mudaram
 *   engine.updateWalls(newWalls); // Invalida cache e reconstrói índice espacial
 *   engine.dispose(); // Limpa recursos
 */
export class VisibilityEngine {
  private gridHash: SpatialGridHash;
  private walls: VisionWall[];
  private maxRadius: number;
  private dirty = true;
  private cacheKey: string | null = null;
  private cachedPolygon: Point[] | null = null;

  constructor(
    walls: VisionWall[],
    maxRadius: number = DEFAULT_VISIBILITY_ENGINE_CONFIG.maxRadius!,
    cellSize: number = DEFAULT_VISIBILITY_ENGINE_CONFIG.cellSize!
  ) {
    this.maxRadius = maxRadius;
    this.walls = walls.filter((w) => w.blocks_vision);
    this.gridHash = new SpatialGridHash({ cellSize });
    this.buildGrid();
  }

  /* --------------------------------------------------------------------------
     Atualiza as paredes e invalida o cache.
     Chamar quando uma porta abre/fecha (toggle_battle_door) ou uma parede é editada.
     -------------------------------------------------------------------------- */

  updateWalls(walls: VisionWall[]): void {
    this.walls = walls.filter((w) => w.blocks_vision);
    this.dirty = true;
    this.cacheKey = null;
    this.cachedPolygon = null;
    this.buildGrid();
  }

  /* --------------------------------------------------------------------------
     Adiciona uma única parede e invalida o cache.
     -------------------------------------------------------------------------- */

  addWall(wall: VisionWall): void {
    if (!wall.blocks_vision) return;
    this.walls.push(wall);
    this.dirty = true;
    this.cacheKey = null;
    this.cachedPolygon = null;
    this.gridHash.addWall(wall);
  }

  /* --------------------------------------------------------------------------
     Remove uma parede e invalida o cache.
     -------------------------------------------------------------------------- */

  removeWall(wall: VisionWall): void {
    const idx = this.walls.indexOf(wall);
    if (idx >= 0) {
      this.walls.splice(idx, 1);
      this.dirty = true;
      this.cacheKey = null;
      this.cachedPolygon = null;
      this.gridHash.removeWall(wall);
    }
  }

  /* --------------------------------------------------------------------------
     Calcula o polígono de visibilidade com cache por dirty flag.
     Se as paredes não mudaram desde a última consulta com os mesmos parâmetros,
     retorna o resultado em cache em O(1).
     -------------------------------------------------------------------------- */

  computeVisibility(source: Point, maxRadius?: number, startAngle = 0, endAngle = TAU): Point[] {
    const radius = maxRadius ?? this.maxRadius;
    const key = `${source.x},${source.y},${radius},${startAngle},${endAngle}`;

    if (!this.dirty && this.cacheKey === key && this.cachedPolygon) {
      return this.cachedPolygon;
    }

    // Se o cache está sujo ou a chave mudou, recalcula usando o grid hash.
    const visionWalls = this.dirty
      ? this.walls
      : this.gridHash.queryCircle(source.x, source.y, radius);

    const polygon = computeVisibilityPolygon(source, visionWalls, radius, startAngle, endAngle);

    if (!this.dirty) {
      this.cacheKey = key;
      this.cachedPolygon = polygon;
    }

    return polygon;
  }

  /* --------------------------------------------------------------------------
     Testa se um ponto é visível, usando o grid hash para limitar paredes testadas.
     -------------------------------------------------------------------------- */

  isPointVisible(source: Point, target: Point, maxRadius?: number): boolean {
    const radius = maxRadius ?? this.maxRadius;
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const d = Math.hypot(dx, dy);

    if (d === 0) return true;
    if (d > radius) return false;

    const dir = { x: dx / d, y: dy / d };

    // Usa o grid hash para buscar apenas paredes próximas ao segmento.
    const nearbyWalls = this.dirty
      ? this.walls
      : this.gridHash.queryCircle(source.x, source.y, radius);

    const visionWalls = nearbyWalls.filter((w) => w.blocks_vision);

    for (const w of visionWalls) {
      const hit = raySegmentIntersection(source, dir, w);
      if (hit && hit.t < d - EPS) return false;
    }

    return true;
  }

  /* --------------------------------------------------------------------------
     Gera células reveladas (grade quadrada) com cache.
     -------------------------------------------------------------------------- */

  computeRevealedCells(
    source: Point,
    cellSize: number,
    cols: number,
    rows: number,
    revealRadius: number
  ): string[] {
    const poly = this.computeVisibility(source, revealRadius);
    const revealed: string[] = [];
    const radius2 = revealRadius * revealRadius;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = c * cellSize + cellSize / 2;
        const cy = r * cellSize + cellSize / 2;
        if (dist2(source, { x: cx, y: cy }) > radius2) continue;
        if (pointInPolygon({ x: cx, y: cy }, poly)) revealed.push(`${c},${r}`);
      }
    }

    return revealed;
  }

  /* --------------------------------------------------------------------------
     Estatísticas para diagnóstico.
     -------------------------------------------------------------------------- */

  getStats() {
    return {
      wallCount: this.walls.length,
      gridStats: this.gridHash.getStats(),
      dirty: this.dirty,
      cached: this.cachedPolygon !== null,
    };
  }

  /* --------------------------------------------------------------------------
     Libera recursos.
     -------------------------------------------------------------------------- */

  dispose(): void {
    this.walls = [];
    this.gridHash = new SpatialGridHash({ cellSize: DEFAULT_VISIBILITY_ENGINE_CONFIG.cellSize! });
    this.dirty = true;
    this.cacheKey = null;
    this.cachedPolygon = null;
  }

  /* --------------------------------------------------------------------------
     Privados.
     -------------------------------------------------------------------------- */

  private buildGrid(): void {
    this.gridHash.setWalls(this.walls);
    this.dirty = false;
  }
}

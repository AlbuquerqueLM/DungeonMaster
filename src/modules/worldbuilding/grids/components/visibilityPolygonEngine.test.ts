/* ============================================================================
   DungeonMaster — Testes do Motor de Visibilidade (Passo 23/50)
   Testa interseção raio-segmento, polígono de visibilidade, ponto visível
   e máscara de células reveladas.
   ============================================================================ */

import { describe, it, expect } from 'vitest';
import {
  raySegmentIntersection,
  computeVisibilityPolygon,
  isPointVisible,
  computeRevealedCells,
  toVisionWalls,
} from './visibilityPolygonEngine';

const wall = (x1: number, y1: number, x2: number, y2: number, blocks = true) => ({
  x1,
  y1,
  x2,
  y2,
  blocks_vision: blocks,
});

describe('raySegmentIntersection', () => {
  it('retorna ponto de interseção quando o raio cruza o segmento', () => {
    const r = raySegmentIntersection({ x: 0, y: 0 }, { x: 1, y: 0 }, wall(0.5, -1, 0.5, 1));
    expect(r).not.toBeNull();
    expect(r!.point).toEqual({ x: 0.5, y: 0 });
    expect(r!.t).toBeCloseTo(0.5);
  });

  it('não intersecta segmento paralelo ao raio', () => {
    const r = raySegmentIntersection({ x: 0, y: 0 }, { x: 1, y: 0 }, wall(0, 1, 2, 1));
    expect(r).toBeNull();
  });

  it('ignora segmento atrás da origem', () => {
    const r = raySegmentIntersection({ x: 0, y: 0 }, { x: 1, y: 0 }, wall(-1, -1, -1, 1));
    expect(r).toBeNull();
  });

  it('interseção em ponto final do segmento', () => {
    const r = raySegmentIntersection({ x: 0, y: 0 }, { x: 1, y: 0 }, wall(1, -1, 1, 1));
    expect(r).not.toBeNull();
    expect(r!.point.x).toBeCloseTo(1);
  });

  it('segmento colinear com o raio retorna null', () => {
    const r = raySegmentIntersection({ x: 0, y: 0 }, { x: 1, y: 0 }, wall(0.5, 0, 2, 0));
    expect(r).toBeNull();
  });
});

describe('computeVisibilityPolygon', () => {
  it('sem paredes retorna polígono circular aproximado no raio máximo', () => {
    const poly = computeVisibilityPolygon({ x: 0, y: 0 }, [], 100);
    expect(poly.length).toBeGreaterThan(3);
    for (const p of poly) {
      expect(Math.hypot(p.x, p.y)).toBeCloseTo(100, 0);
    }
  });

  it('parede vertical opaca bloqueia visão além dela', () => {
    const walls = [wall(-0.1, -100, -0.1, 100)];
    const poly = computeVisibilityPolygon({ x: 0, y: 0 }, walls, 1000);
    // Todos os vértices devem estar à frente da parede (x >= aproximadamente 0)
    for (const p of poly) expect(p.x).toBeGreaterThanOrEqual(-1);
  });

  it('parede que não bloqueia visão é ignorada', () => {
    const walls = [wall(-0.1, -100, -0.1, 100, false)];
    const poly = computeVisibilityPolygon({ x: 0, y: 0 }, walls, 100);
    // Sem paredes bloqueando: vértices no raio máximo
    for (const p of poly) {
      expect(Math.hypot(p.x, p.y)).toBeCloseTo(100, 0);
    }
  });

  it('raio máximo limita o polígono mesmo sem paredes', () => {
    const poly = computeVisibilityPolygon({ x: 0, y: 0 }, [], 50);
    for (const p of poly) {
      expect(Math.hypot(p.x, p.y)).toBeCloseTo(50, 0);
    }
  });

  it('retorna array vazio se raio máximo é zero', () => {
    const poly = computeVisibilityPolygon({ x: 0, y: 0 }, [], 0);
    expect(poly.length).toBe(0);
  });
});

describe('isPointVisible', () => {
  it('ponto sem obstrução é visível', () => {
    expect(isPointVisible({ x: 0, y: 0 }, { x: 10, y: 0 }, [], 100)).toBe(true);
  });

  it('parede entre origem e alvo torna invisível', () => {
    const walls = [wall(5, -1, 5, 1)];
    expect(isPointVisible({ x: 0, y: 0 }, { x: 10, y: 0 }, walls, 100)).toBe(false);
  });

  it('parede fora do caminho não bloqueia', () => {
    const walls = [wall(5, 10, 5, 20)];
    expect(isPointVisible({ x: 0, y: 0 }, { x: 10, y: 0 }, walls, 100)).toBe(true);
  });

  it('alvo fora do raio máximo não é visível', () => {
    expect(isPointVisible({ x: 0, y: 0 }, { x: 200, y: 0 }, [], 100)).toBe(false);
  });

  it('origem igual ao alvo é visível', () => {
    expect(isPointVisible({ x: 0, y: 0 }, { x: 0, y: 0 }, [], 100)).toBe(true);
  });

  it('parede exatamente no alvo não bloqueia (hit.t >= d - EPS)', () => {
    const walls = [wall(10, -1, 10, 1)];
    expect(isPointVisible({ x: 0, y: 0 }, { x: 10, y: 0 }, walls, 100)).toBe(true);
  });
});

describe('computeRevealedCells', () => {
  it('retorna células dentro do polígono de visão', () => {
    const walls = [wall(30, 0, 30, 100)];
    const cells = computeRevealedCells({ x: 0, y: 0 }, walls, 10, 20, 20, 50);
    expect(cells.length).toBeGreaterThan(0);
  });

  it('células além de parede opaca não são reveladas', () => {
    const walls = [wall(30, 0, 30, 100)];
    const cells = computeRevealedCells({ x: 0, y: 0 }, walls, 10, 20, 20, 100);
    const beyondWall = cells.filter((c) => {
      const parts = c.split(',').map(Number);
      const x = parts[0];
      return x !== undefined && x >= 3;
    });
    expect(beyondWall.length).toBe(0);
  });

  it('sem paredes revela todas as células dentro do raio', () => {
    const cells = computeRevealedCells({ x: 0, y: 0 }, [], 10, 5, 5, 30);
    expect(cells.length).toBeGreaterThan(0);
  });

  it('raio zero não revela nenhuma célula', () => {
    const cells = computeRevealedCells({ x: 0, y: 0 }, [], 10, 5, 5, 0);
    expect(cells.length).toBe(0);
  });
});

describe('toVisionWalls', () => {
  it('converte segmento do backend para formato do engine', () => {
    const input = [{ x1: 0, y1: 0, x2: 10, y2: 0, blocks_vision: true }];
    const result = toVisionWalls(input);
    expect(result).toEqual([{ x1: 0, y1: 0, x2: 10, y2: 0, blocks_vision: true }]);
  });

  it('mantém blocks_vision false', () => {
    const input = [{ x1: 0, y1: 0, x2: 10, y2: 0, blocks_vision: false }];
    const result = toVisionWalls(input);
    expect(result.length).toBe(1);
    expect(result[0]!.blocks_vision).toBe(false);
  });
});

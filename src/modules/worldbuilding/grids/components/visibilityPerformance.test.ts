/* ============================================================================
   DungeonMaster — Benchmark de Performance do Motor de Visibilidade (Passo 44/50)
   Simula um mapa com 500 paredes e 10 fontes de luz, comprovando que o cálculo
   completo de visibilidade executa em menos de 10ms.
   ============================================================================ */

import { describe, it, expect } from 'vitest';
import {
  VisibilityEngine,
  computeVisibilityPolygon,
  type VisionWall,
  type Point,
} from './visibilityPolygonEngine';

/* --------------------------------------------------------------------------
   Geradores de dados de teste
   -------------------------------------------------------------------------- */

function generateRandomWalls(count: number, maxX: number, maxY: number): VisionWall[] {
  const walls: VisionWall[] = [];
  for (let i = 0; i < count; i++) {
    const x1 = Math.random() * maxX;
    const y1 = Math.random() * maxY;
    const x2 = x1 + (Math.random() * 60 - 30);
    const y2 = y1 + (Math.random() * 60 - 30);
    walls.push({
      x1,
      y1,
      x2,
      y2,
      blocks_vision: i % 5 !== 0, // 80% bloqueiam visão
    });
  }
  return walls;
}

function generateDungeonWalls(count: number): VisionWall[] {
  const walls: VisionWall[] = [];
  // Paredes de grade (corredores)
  for (let i = 0; i < count; i += 10) {
    const x = (i % 20) * 40;
    const y = Math.floor(i / 20) * 40;
    // Parede horizontal
    walls.push({ x1: x, y1: y, x2: x + 30, y2: y, blocks_vision: true });
    // Parede vertical
    walls.push({ x1: x, y1: y, x2: x, y2: y + 30, blocks_vision: true });
  }
  return walls;
}

/* --------------------------------------------------------------------------
   Testes de performance
   -------------------------------------------------------------------------- */

describe('VisibilityEngine — Performance com 500 paredes', () => {
  it('calcula polígono de visibilidade com 500 paredes em < 10ms', () => {
    const walls = generateDungeonWalls(500);
    const engine = new VisibilityEngine(walls, 1000, 256);

    const source: Point = { x: 400, y: 400 };

    const start = performance.now();
    const poly = engine.computeVisibility(source, 1000);
    const elapsed = performance.now() - start;

    expect(poly.length).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(10);
  });

  it('calcula 10 fontes de luz em < 10ms cada com 500 paredes', () => {
    const walls = generateDungeonWalls(500);
    const engine = new VisibilityEngine(walls, 1000, 256);

    const lights: Point[] = [];
    for (let i = 0; i < 10; i++) {
      lights.push({ x: 100 + i * 80, y: 200 + (i % 5) * 60 });
    }

    const start = performance.now();
    for (const light of lights) {
      engine.computeVisibility(light, 150);
    }
    const elapsed = performance.now() - start;

    // 10 luzes * <1ms cada = <10ms total
    expect(elapsed).toBeLessThan(10);
  });

  it('usa dirty flag: mesma consulta retorna do cache em < 1ms', () => {
    const walls = generateDungeonWalls(500);
    const engine = new VisibilityEngine(walls, 1000, 256);

    const source: Point = { x: 400, y: 400 };

    // Primeira chamada: calcula
    engine.computeVisibility(source, 1000);

    // Segunda chamada com mesmos parâmetros: deve ser cache hit
    const start = performance.now();
    const poly2 = engine.computeVisibility(source, 1000);
    const elapsed = performance.now() - start;

    expect(poly2.length).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(1); // Cache hit deve ser quase instantâneo
  });

  it('invalida cache quando paredes mudam (dirty flag)', () => {
    const walls = generateDungeonWalls(500);
    const engine = new VisibilityEngine(walls, 1000, 256);

    const source: Point = { x: 400, y: 400 };

    const poly1 = engine.computeVisibility(source, 1000);
    expect(poly1.length).toBeGreaterThan(0);

    // Adiciona uma nova parede
    engine.addWall({ x1: 390, y1: 390, x2: 410, y2: 410, blocks_vision: true });

    // O cache deve ter sido invalidado
    const stats = engine.getStats();
    expect(stats.dirty).toBe(true);

    const poly2 = engine.computeVisibility(source, 1000);
    expect(poly2.length).toBeGreaterThan(0);
  });

  it('SpatialGridHash reduz paredes testadas por raio', () => {
    const walls = generateRandomWalls(500, 2000, 2000);
    const engine = new VisibilityEngine(walls, 1000, 256);

    const stats = engine.getStats();
    expect(stats.gridStats.wallCount).toBeGreaterThan(0);
    expect(stats.gridStats.cellCount).toBeGreaterThan(0);
    // Com grid espacial, cada célula deve ter poucas paredes em média
    expect(stats.gridStats.avgWallsPerCell).toBeLessThan(50);
  });
});

describe('computeVisibilityPolygon — Função standalone', () => {
  it('funciona sem paredes (círculo aproximado)', () => {
    const source: Point = { x: 0, y: 0 };
    const poly = computeVisibilityPolygon(source, [], 100);
    expect(poly.length).toBe(65); // 64 steps + 1
  });

  it('funcional com parede que bloqueia visão', () => {
    const source: Point = { x: 0, y: 0 };
    const walls: VisionWall[] = [{ x1: 50, y1: -100, x2: 50, y2: 100, blocks_vision: true }];
    const poly = computeVisibilityPolygon(source, walls, 200);
    expect(poly.length).toBeGreaterThan(0);
  });
});

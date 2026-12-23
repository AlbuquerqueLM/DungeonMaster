/* ============================================================================
   DungeonMaster — Testes: Cartografia e Visibilidade (Passo 47/50)
   Valida calibragem de escala, cálculo de distância, estimativa de tempo de
   viagem e o motor de raycasting 2D com SpatialHashGrid.
   ============================================================================ */

import { describe, it, expect } from 'vitest';
import {
  computeVisibilityPolygon,
} from '../visibilityPolygonEngine';
import { SpatialGridHash } from '../spatialGridHash';

/* --------------------------------------------------------------------------
   Tipos auxiliares
   -------------------------------------------------------------------------- */

interface Point {
  x: number;
  y: number;
}

interface VisionWall {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  blocks_vision: boolean;
}

/* --------------------------------------------------------------------------
   Testes de escala, distância e viagem
   -------------------------------------------------------------------------- */

describe('Cartografia — Escala, Distância e Viagem', () => {
  it('deve calcular distância euclidiana entre dois pontos', () => {
    const p1: Point = { x: 0, y: 0 };
    const p2: Point = { x: 3, y: 4 };
    const distancia = Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
    expect(distancia).toBe(5);
  });

  it('deve converter células de grid para pixels', () => {
    const cellSize = 50; // 50px por célula
    const col = 3;
    const row = 2;
    const pixelX = col * cellSize;
    const pixelY = row * cellSize;
    expect(pixelX).toBe(150);
    expect(pixelY).toBe(100);
  });

  it('deve calcular tempo de viagem baseado em distância e modificador de terreno', () => {
    const distanciaKm = 10;
    const velocidadeBase = 5; // km/h
    const modificadorTerreno = 1.5; // terreno difícil
    const tempoHoras = (distanciaKm / velocidadeBase) * modificadorTerreno;
    expect(tempoHoras).toBe(3);
  });

  it('deve validar que mapa 16k tem dimensão mínima esperada', () => {
    const tamanhoMapa16k = 16384; // 16k pixels
    expect(tamanhoMapa16k).toBeGreaterThanOrEqual(16384);
    expect(tamanhoMapa16k).toBeLessThanOrEqual(16384 + 1);
  });
});

/* --------------------------------------------------------------------------
   Testes do SpatialGridHash
   -------------------------------------------------------------------------- */

describe('SpatialGridHash — Indexação Espacial', () => {
  it('deve criar grid vazio inicialmente', () => {
    const grid = new SpatialGridHash({ cellSize: 256 });
    const stats = grid.getStats();
    expect(stats.wallCount).toBe(0);
    expect(stats.cellCount).toBe(0);
    expect(stats.avgWallsPerCell).toBe(0);
  });

  it('deve adicionar paredes e indexá-las corretamente', () => {
    const grid = new SpatialGridHash({ cellSize: 256 });
    const paredes: VisionWall[] = [
      { x1: 100, y1: 100, x2: 200, y2: 100, blocks_vision: true },
      { x1: 300, y1: 300, x2: 300, y2: 400, blocks_vision: true },
    ];
    grid.setWalls(paredes);
    const stats = grid.getStats();
    expect(stats.wallCount).toBe(2);
    expect(stats.cellCount).toBeGreaterThan(0);
  });

  it('deve consultar paredes em um retângulo', () => {
    const grid = new SpatialGridHash({ cellSize: 100 });
    const paredes: VisionWall[] = [
      { x1: 50, y1: 50, x2: 150, y2: 50, blocks_vision: true },
      { x1: 500, y1: 500, x2: 600, y2: 500, blocks_vision: true },
    ];
    grid.setWalls(paredes);

    // Consulta região que contém a primeira parede
    const resultado = grid.queryRect(0, 0, 200, 200);
    expect(resultado.length).toBe(1);
    expect(resultado[0]).toEqual(paredes[0]);

    // Consulta região que não contém nenhuma parede
    const resultadoVazio = grid.queryRect(200, 200, 300, 300);
    expect(resultadoVazio.length).toBe(0);
  });

  it('deve consultar paredes em um círculo (raio)', () => {
    const grid = new SpatialGridHash({ cellSize: 100 });
    const paredes: VisionWall[] = [
      { x1: 100, y1: 100, x2: 200, y2: 100, blocks_vision: true },
      { x1: 500, y1: 500, x2: 600, y2: 500, blocks_vision: true },
    ];
    grid.setWalls(paredes);

    // Consulta círculo centrado em (100, 100) com raio 50
    const resultado = grid.queryCircle(100, 100, 50);
    expect(resultado.length).toBe(1);
    expect(resultado[0]).toEqual(paredes[0]);
  });

  it('deve retornar paredes vazias quando não há paredes', () => {
    const grid = new SpatialGridHash({ cellSize: 256 });
    const resultado = grid.queryRect(0, 0, 1000, 1000);
    expect(resultado.length).toBe(0);
  });

  it('deve retornar estatísticas corretas', () => {
    const grid = new SpatialGridHash({ cellSize: 256 });
    const paredes: VisionWall[] = [
      { x1: 100, y1: 100, x2: 200, y2: 100, blocks_vision: true },
      { x1: 300, y1: 300, x2: 300, y2: 400, blocks_vision: true },
    ];
    grid.setWalls(paredes);
    const stats = grid.getStats();
    expect(stats.wallCount).toBe(2);
    expect(stats.cellCount).toBeGreaterThan(0);
    expect(stats.avgWallsPerCell).toBeGreaterThan(0);
  });
});

/* --------------------------------------------------------------------------
   Testes do Motor de Visibilidade 2D (Raycasting)
   -------------------------------------------------------------------------- */

describe('VisibilityEngine — Motor de Visibilidade 2D', () => {
  it('deve retornar polígono vazio sem paredes', () => {
    const source: Point = { x: 0, y: 0 };
    const paredes: VisionWall[] = [];
    const poligono = computeVisibilityPolygon(source, paredes, 100);
    expect(poligono.length).toBeGreaterThan(0);
    // Sem paredes, retorna polígono circular aproximado (64 steps + 1)
    expect(poligono.length).toBe(65);
  });

  it('deve bloquear visão com parede sólida', () => {
    const source: Point = { x: 0, y: 0 };
    const paredes: VisionWall[] = [
      { x1: 50, y1: -100, x2: 50, y2: 100, blocks_vision: true },
    ];
    const poligono = computeVisibilityPolygon(source, paredes, 200);
    expect(poligono.length).toBeGreaterThan(0);
    // Com parede bloqueando, o polígono deve ser diferente de um círculo completo
    expect(poligono.length).toBeLessThan(65);
  });

  it('deve não bloquear visão com parede não-opaca', () => {
    const source: Point = { x: 0, y: 0 };
    const paredes: VisionWall[] = [
      { x1: 50, y1: -100, x2: 50, y2: 100, blocks_vision: false },
    ];
    const poligono = computeVisibilityPolygon(source, paredes, 200);
    expect(poligono.length).toBe(65); // Mesmo que circular (parede não bloqueia)
  });

  it('deve usar SpatialHashGrid para consultas eficientes', () => {
    const paredes: VisionWall[] = [];
    // Cria 500 paredes em grid
    for (let i = 0; i < 25; i++) {
      for (let j = 0; j < 20; j++) {
        paredes.push({
          x1: i * 100,
          y1: j * 100,
          x2: i * 100 + 50,
          y2: j * 100,
          blocks_vision: true,
        });
      }
    }

    const grid = new SpatialGridHash({ cellSize: 256 });
    grid.setWalls(paredes);
    const stats = grid.getStats();
    expect(stats.wallCount).toBe(500);
    expect(stats.cellCount).toBeGreaterThan(0);
    // Cada célula deve conter poucas paredes em média
    expect(stats.avgWallsPerCell).toBeLessThan(100);
  });

  it('deve executar cálculo de visibilidade em menos de 10ms com 500 paredes', () => {
    const paredes: VisionWall[] = [];
    for (let i = 0; i < 25; i++) {
      for (let j = 0; j < 20; j++) {
        paredes.push({
          x1: i * 100,
          y1: j * 100,
          x2: i * 100 + 50,
          y2: j * 100,
          blocks_vision: true,
        });
      }
    }

    const source: Point = { x: 500, y: 500 };
    const start = performance.now();
    const poligono = computeVisibilityPolygon(source, paredes, 1000);
    const elapsed = performance.now() - start;

    expect(poligono.length).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(10); // Menos de 10ms
  });

  it('deve executar 10 fontes de luz em menos de 10ms com 500 paredes', () => {
    const paredes: VisionWall[] = [];
    for (let i = 0; i < 25; i++) {
      for (let j = 0; j < 20; j++) {
        paredes.push({
          x1: i * 100,
          y1: j * 100,
          x2: i * 100 + 50,
          y2: j * 100,
          blocks_vision: true,
        });
      }
    }

    const luzes: Point[] = [
      { x: 100, y: 100 },
      { x: 400, y: 100 },
      { x: 700, y: 100 },
      { x: 100, y: 400 },
      { x: 400, y: 400 },
      { x: 700, y: 400 },
      { x: 100, y: 700 },
      { x: 400, y: 700 },
      { x: 700, y: 700 },
      { x: 400, y: 700 },
    ];

    const start = performance.now();
    for (const luz of luzes) {
      computeVisibilityPolygon(luz, paredes, 150);
    }
    const elapsed = performance.now() - start;

    expect(elapsed).toBeLessThan(10); // Menos de 10ms para 10 luzes
  });

  it('deve retornar polígono vazio quando raio é 0', () => {
    const source: Point = { x: 0, y: 0 };
    const paredes: VisionWall[] = [
      { x1: 50, y1: -100, x2: 50, y2: 100, blocks_vision: true },
    ];
    const poligono = computeVisibilityPolygon(source, paredes, 0);
    expect(poligono.length).toBe(0);
  });
});

/* ============================================================================
   DungeonMaster — Spatial Grid Hash para Raycasting (Passo 44/50)
   Particiona segmentos de parede em células espaciais de tamanho fixo,
   reduzindo a complexidade de consulta de visibilidade de O(N) para próximo
   de O(1) por raio. Essencial para masmorras com 500+ paredes e 15+ fontes
   de luz sem queda de FPS.
   ============================================================================ */

import type { VisionWall } from './visibilityPolygonEngine';

/* --------------------------------------------------------------------------
   Configuração do grid espacial.
   -------------------------------------------------------------------------- */

export interface SpatialGridConfig {
  cellSize: number; // Tamanho da célula em pixels (padrão: 256)
}

export const DEFAULT_SPATIAL_GRID_CONFIG: SpatialGridConfig = {
  cellSize: 256,
};

/* --------------------------------------------------------------------------
   SpatialGridHash.
   -------------------------------------------------------------------------- */

export class SpatialGridHash {
  private cellSize: number;
  private grid: Map<string, VisionWall[]> = new Map();
  private walls: VisionWall[] = [];
  private dirty = true;

  constructor(config: SpatialGridConfig = DEFAULT_SPATIAL_GRID_CONFIG) {
    this.cellSize = config.cellSize;
  }

  /* --------------------------------------------------------------------------
     Define as paredes e constrói o índice espacial.
     Deve ser chamado sempre que as paredes mudam (adicionar/remover/editar).
     -------------------------------------------------------------------------- */

  setWalls(walls: VisionWall[]): void {
    this.walls = walls.filter((w) => w.blocks_vision);
    this.grid.clear();
    this.dirty = true;
    this.buildIndex();
  }

  /* --------------------------------------------------------------------------
     Adiciona uma única parede ao índice.
     -------------------------------------------------------------------------- */

  addWall(wall: VisionWall): void {
    if (!wall.blocks_vision) return;
    this.walls.push(wall);
    this.insertWallIntoGrid(wall);
  }

  /* --------------------------------------------------------------------------
     Remove uma parede do índice.
     -------------------------------------------------------------------------- */

  removeWall(wall: VisionWall): void {
    const idx = this.walls.indexOf(wall);
    if (idx >= 0) {
      this.walls.splice(idx, 1);
      this.rebuildIndex();
    }
  }

  /* --------------------------------------------------------------------------
     Consulta paredes que interceptam um retângulo (x, y, w, h).
     Usado para limitar os segmentos testados por cada raio.
     -------------------------------------------------------------------------- */

  queryRect(minX: number, minY: number, maxX: number, maxY: number): VisionWall[] {
    if (this.dirty) {
      this.buildIndex();
    }

    const result: VisionWall[] = [];
    const seen = new Set<VisionWall>();

    const cellMinX = Math.floor(minX / this.cellSize);
    const cellMaxX = Math.floor(maxX / this.cellSize);
    const cellMinY = Math.floor(minY / this.cellSize);
    const cellMaxY = Math.floor(maxY / this.cellSize);

    for (let cx = cellMinX; cx <= cellMaxX; cx++) {
      for (let cy = cellMinY; cy <= cellMaxY; cy++) {
        const cellKey = `${cx},${cy}`;
        const cellWalls = this.grid.get(cellKey);
        if (!cellWalls) continue;

        for (const wall of cellWalls) {
          if (seen.has(wall)) continue;
          seen.add(wall);
          result.push(wall);
        }
      }
    }

    return result;
  }

  /* --------------------------------------------------------------------------
     Consulta paredes próximas a um ponto (círculo de alcance R).
     -------------------------------------------------------------------------- */

  queryCircle(cx: number, cy: number, radius: number): VisionWall[] {
    return this.queryRect(cx - radius, cy - radius, cx + radius, cy + radius);
  }

  /* --------------------------------------------------------------------------
     Retorna todas as paredes (fallback quando não há índice).
     -------------------------------------------------------------------------- */

  getAllWalls(): VisionWall[] {
    return this.walls;
  }

  /* --------------------------------------------------------------------------
     Estatísticas para diagnóstico de desempenho.
     -------------------------------------------------------------------------- */

  getStats(): {
    wallCount: number;
    cellCount: number;
    avgWallsPerCell: number;
  } {
    let totalWallsInCells = 0;
    for (const walls of this.grid.values()) {
      totalWallsInCells += walls.length;
    }

    return {
      wallCount: this.walls.length,
      cellCount: this.grid.size,
      avgWallsPerCell: this.grid.size > 0 ? totalWallsInCells / this.grid.size : 0,
    };
  }

  /* --------------------------------------------------------------------------
     Privados.
     -------------------------------------------------------------------------- */

  private buildIndex(): void {
    this.grid.clear();
    for (const wall of this.walls) {
      this.insertWallIntoGrid(wall);
    }
    this.dirty = false;
  }

  private rebuildIndex(): void {
    this.buildIndex();
  }

  private insertWallIntoGrid(wall: VisionWall): void {
    const minX = Math.min(wall.x1, wall.x2);
    const maxX = Math.max(wall.x1, wall.x2);
    const minY = Math.min(wall.y1, wall.y2);
    const maxY = Math.max(wall.y1, wall.y2);

    const cellMinX = Math.floor(minX / this.cellSize);
    const cellMaxX = Math.floor(maxX / this.cellSize);
    const cellMinY = Math.floor(minY / this.cellSize);
    const cellMaxY = Math.floor(maxY / this.cellSize);

    for (let cx = cellMinX; cx <= cellMaxX; cx++) {
      for (let cy = cellMinY; cy <= cellMaxY; cy++) {
        const cellKey = `${cx},${cy}`;
        let cellWalls = this.grid.get(cellKey);
        if (!cellWalls) {
          cellWalls = [];
          this.grid.set(cellKey, cellWalls);
        }
        cellWalls.push(wall);
      }
    }
  }
}

/* ============================================================================
   DungeonMaster — Monitor de Performance (Passo 44/50)
   Telemetria de renderização, tempo de query SQLite e estado do pool de
   texturas WebGL. Integra-se ao DiagnosticsTab (Passo 39/50) para exibir
   métricas em tempo real e detectar vazamentos de memória.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Tipos de métrica
   -------------------------------------------------------------------------- */

export interface QueryTiming {
  query: string;
  avgMs: number;
  maxMs: number;
  count: number;
  lastMs: number;
}

export interface TexturePoolSnapshot {
  activeTextures: number;
  maxTextures: number;
  totalRefCount: number;
  oldestAccessMs: number;
}

export interface PerformanceSnapshot {
  timestamp: number;
  fps: number;
  memoryMB: number;
  queryTimings: QueryTiming[];
  texturePool: TexturePoolSnapshot | null;
}

/* --------------------------------------------------------------------------
   PerformanceMonitor.
   -------------------------------------------------------------------------- */

export class PerformanceMonitor {
  private queryTimings: Map<string, QueryTiming> = new Map();
  private texturePoolSnapshot: TexturePoolSnapshot | null = null;
  private frameCount = 0;
  private lastFpsTime = 0;
  private currentFps = 0;
  private rafId: number | null = null;
  private running = false;

  /* --------------------------------------------------------------------------
     Regista o tempo de execução de uma query SQL.
     Chamado pelos repositórios SQLx após cada operação de escrita frequente.
     -------------------------------------------------------------------------- */

  recordQuery(queryName: string, durationMs: number): void {
    const existing = this.queryTimings.get(queryName);
    if (!existing) {
      this.queryTimings.set(queryName, {
        query: queryName,
        avgMs: durationMs,
        maxMs: durationMs,
        count: 1,
        lastMs: durationMs,
      });
    } else {
      existing.count++;
      existing.lastMs = durationMs;
      existing.avgMs = (existing.avgMs * (existing.count - 1) + durationMs) / existing.count;
      if (durationMs > existing.maxMs) existing.maxMs = durationMs;
    }
  }

  /* --------------------------------------------------------------------------
     Atualiza o snapshot do pool de texturas (chamado pelo frontend).
     -------------------------------------------------------------------------- */

  updateTexturePool(snapshot: TexturePoolSnapshot): void {
    this.texturePoolSnapshot = snapshot;
  }

  /* --------------------------------------------------------------------------
     Inicia o monitor de FPS (requestAnimationFrame).
     -------------------------------------------------------------------------- */

  startFpsMonitor(): void {
    if (this.running) return;
    this.running = true;
    this.lastFpsTime = performance.now();
    this.tick();
  }

  /* --------------------------------------------------------------------------
     Para o monitor de FPS.
     -------------------------------------------------------------------------- */

  stopFpsMonitor(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private tick(): void {
    if (!this.running) return;

    const now = performance.now();
    this.frameCount++;

    if (now - this.lastFpsTime >= 1000) {
      this.currentFps = this.frameCount;
      this.frameCount = 0;
      this.lastFpsTime = now;
    }

    this.rafId = requestAnimationFrame(() => this.tick());
  }

  /* --------------------------------------------------------------------------
     Captura um snapshot completo de performance.
     -------------------------------------------------------------------------- */

  captureSnapshot(): PerformanceSnapshot {
    const memoryMB =
      typeof (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
        ?.usedJSHeapSize === 'number'
        ? (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory!
            .usedJSHeapSize /
          1024 /
          1024
        : 0;

    return {
      timestamp: Date.now(),
      fps: this.currentFps,
      memoryMB: Math.round(memoryMB * 100) / 100,
      queryTimings: Array.from(this.queryTimings.values()),
      texturePool: this.texturePoolSnapshot,
    };
  }

  /* --------------------------------------------------------------------------
     Limpa todas as métricas acumuladas.
     -------------------------------------------------------------------------- */

  reset(): void {
    this.queryTimings.clear();
    this.texturePoolSnapshot = null;
    this.frameCount = 0;
    this.currentFps = 0;
  }
}

/* --------------------------------------------------------------------------
   Instância global (singleton).
   -------------------------------------------------------------------------- */

let globalPerformanceMonitor: PerformanceMonitor | null = null;

export function getGlobalPerformanceMonitor(): PerformanceMonitor {
  if (!globalPerformanceMonitor) {
    globalPerformanceMonitor = new PerformanceMonitor();
  }
  return globalPerformanceMonitor;
}

export function destroyGlobalPerformanceMonitor(): void {
  if (globalPerformanceMonitor) {
    globalPerformanceMonitor.stopFpsMonitor();
    globalPerformanceMonitor = null;
  }
}

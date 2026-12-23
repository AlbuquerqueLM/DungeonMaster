/* ============================================================================
   DungeonMaster — Gerenciador de Texturas GPU com Cache LRU (Passo 44/50)
   Gerencia texturas PixiJS v8 com orçamento de VRAM, descarte determinístico
   e limpeza ao desmontar componentes. Evita vazamentos de memória em
   campanhas gigantescas com mapas 16k e centenas de tokens.
   ============================================================================ */

import { Texture } from 'pixi.js';

/* --------------------------------------------------------------------------
   Entrada de textura no cache LRU.
   -------------------------------------------------------------------------- */

interface TextureCacheEntry {
  key: string;
  texture: Texture;
  lastAccess: number;
  refCount: number;
}

/* --------------------------------------------------------------------------
   Configuração do pool.
   -------------------------------------------------------------------------- */

export interface TexturePoolConfig {
  maxTextures: number; // Máximo de texturas ativas na GPU (padrão: 120)
  maxAgeMs: number; // Idade máxima antes de considerar para evicção (padrão: 300s)
}

export const DEFAULT_TEXTURE_POOL_CONFIG: TexturePoolConfig = {
  maxTextures: 120,
  maxAgeMs: 300_000,
};

/* --------------------------------------------------------------------------
   WebGLTexturePoolManager.
   -------------------------------------------------------------------------- */

export class WebGLTexturePoolManager {
  private cache: Map<string, TextureCacheEntry> = new Map();
  private lruOrder: string[] = []; // Mais recente no final
  private config: TexturePoolConfig;
  private destroyed = false;

  constructor(config: TexturePoolConfig = DEFAULT_TEXTURE_POOL_CONFIG) {
    this.config = config;
  }

  /* --------------------------------------------------------------------------
     Adquire uma textura do cache ou carrega via loader.
     -------------------------------------------------------------------------- */

  acquireTexture(key: string, loader: () => Promise<Texture>): Promise<Texture> {
    if (this.destroyed) {
      throw new Error('WebGLTexturePoolManager já foi destruído.');
    }

    const existing = this.cache.get(key);
    if (existing) {
      // Atualiza LRU e ref count.
      this.touch(key);
      existing.refCount++;
      return Promise.resolve(existing.texture);
    }

    return loader().then((texture) => {
      this.evictIfNeeded();
      this.cache.set(key, { key, texture, lastAccess: Date.now(), refCount: 1 });
      this.lruOrder.push(key);
      return texture;
    });
  }

  /* --------------------------------------------------------------------------
     Adquire uma textura síncrona (textura já carregada).
     -------------------------------------------------------------------------- */

  acquireTextureSync(key: string, texture: Texture): Texture {
    if (this.destroyed) {
      throw new Error('WebGLTexturePoolManager já foi destruído.');
    }

    const existing = this.cache.get(key);
    if (existing) {
      this.touch(key);
      existing.refCount++;
      return existing.texture;
    }

    this.evictIfNeeded();
    this.cache.set(key, { key, texture, lastAccess: Date.now(), refCount: 1 });
    this.lruOrder.push(key);
    return texture;
  }

  /* --------------------------------------------------------------------------
     Decrementa ref count; se chegar a zero, marca para evicção futura.
     -------------------------------------------------------------------------- */

  releaseTexture(key: string): void {
    const entry = this.cache.get(key);
    if (!entry) return;

    entry.refCount = Math.max(0, entry.refCount - 1);
    this.touch(key);
  }

  /* --------------------------------------------------------------------------
     Destroi explicitamente uma textura (remove da GPU imediatamente).
     -------------------------------------------------------------------------- */

  destroyTexture(key: string): void {
    const entry = this.cache.get(key);
    if (!entry) return;

    entry.texture.destroy(true);
    this.cache.delete(key);
    this.lruOrder = this.lruOrder.filter((k) => k !== key);
  }

  /* --------------------------------------------------------------------------
     Limpa todo o pool (chamado ao desmontar / trocar de aba).
     -------------------------------------------------------------------------- */

  destroy(): void {
    for (const entry of this.cache.values()) {
      entry.texture.destroy(true);
    }
    this.cache.clear();
    this.lruOrder = [];
    this.destroyed = true;
  }

  /* --------------------------------------------------------------------------
     Estatísticas para telemetria de desempenho.
     -------------------------------------------------------------------------- */

  getStats(): {
    activeTextures: number;
    maxTextures: number;
    totalRefCount: number;
    oldestAccessMs: number;
  } {
    let totalRefCount = 0;
    let oldestAccess = Date.now();

    for (const entry of this.cache.values()) {
      totalRefCount += entry.refCount;
      if (entry.lastAccess < oldestAccess) oldestAccess = entry.lastAccess;
    }

    return {
      activeTextures: this.cache.size,
      maxTextures: this.config.maxTextures,
      totalRefCount,
      oldestAccessMs: Date.now() - oldestAccess,
    };
  }

  /* --------------------------------------------------------------------------
     Privados.
     -------------------------------------------------------------------------- */

  private touch(key: string): void {
    const entry = this.cache.get(key);
    if (!entry) return;

    entry.lastAccess = Date.now();
    // Move para o final da LRU (mais recente).
    this.lruOrder = this.lruOrder.filter((k) => k !== key);
    this.lruOrder.push(key);
  }

  private evictIfNeeded(): void {
    while (this.cache.size >= this.config.maxTextures && this.lruOrder.length > 0) {
      const oldestKey = this.lruOrder[0];
      if (!oldestKey) {
        this.lruOrder.shift();
        continue;
      }
      const entry = this.cache.get(oldestKey);
      if (!entry) {
        this.lruOrder.shift();
        continue;
      }

      // Não evicta texturas com refCount > 0 (em uso ativo).
      if (entry.refCount > 0) break;

      entry.texture.destroy(true);
      this.cache.delete(oldestKey);
      this.lruOrder.shift();
    }
  }
}

/* --------------------------------------------------------------------------
   Instância global (singleton) para uso em toda a aplicação.
   -------------------------------------------------------------------------- */

let globalTexturePool: WebGLTexturePoolManager | null = null;

export function getGlobalTexturePool(): WebGLTexturePoolManager {
  if (!globalTexturePool) {
    globalTexturePool = new WebGLTexturePoolManager();
  }
  return globalTexturePool;
}

export function destroyGlobalTexturePool(): void {
  if (globalTexturePool) {
    globalTexturePool.destroy();
    globalTexturePool = null;
  }
}

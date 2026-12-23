/* ============================================================================
   DungeonMaster — Módulo Graphics Barrel (Passo 44/50)
   Exportações do gerenciador de texturas GPU com cache LRU.
   ============================================================================ */

export {
  WebGLTexturePoolManager,
  DEFAULT_TEXTURE_POOL_CONFIG,
  type TexturePoolConfig,
  getGlobalTexturePool,
  destroyGlobalTexturePool,
} from './texturePoolManager';

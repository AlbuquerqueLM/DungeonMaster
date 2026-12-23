/* ============================================================================
   DungeonMaster — Testes: PendingSaveRegistry (Passo 45/50)
   Valida o registro de autosaves pendentes: registro, flush, marcação de
   sujo/limpo e comportamento quando não há registros pendentes.
   ============================================================================ */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  PendingSaveRegistry,
  getPendingSaveRegistry,
  destroyPendingSaveRegistry,
} from './pendingSaveRegistry';

describe('PendingSaveRegistry', () => {
  beforeEach(() => {
    destroyPendingSaveRegistry();
  });

  afterEach(() => {
    destroyPendingSaveRegistry();
  });

  it('deve retornar false para isDirty quando não há registros', () => {
    const registry = new PendingSaveRegistry();
    expect(registry.isDirty()).toBe(false);
    expect(registry.pendingCount()).toBe(0);
  });

  it('deve registrar uma função de flush e marcar como sujo', () => {
    const registry = new PendingSaveRegistry();
    const flushFn = vi.fn().mockResolvedValue(undefined);

    registry.register('sheet1', flushFn);

    expect(registry.isDirty()).toBe(true);
    expect(registry.pendingCount()).toBe(1);
    expect(registry.pendingKeys()).toContain('sheet1');
  });

  it('deve substituir registro existente para a mesma chave', () => {
    const registry = new PendingSaveRegistry();
    const flushFn1 = vi.fn().mockResolvedValue(undefined);
    const flushFn2 = vi.fn().mockResolvedValue(undefined);

    registry.register('sheet1', flushFn1);
    registry.register('sheet1', flushFn2);

    expect(registry.pendingCount()).toBe(1);
  });

  it('deve executar todos os flushes registrados em flushAll', async () => {
    const registry = new PendingSaveRegistry();
    const flushFn1 = vi.fn().mockResolvedValue(undefined);
    const flushFn2 = vi.fn().mockResolvedValue(undefined);

    registry.register('sheet1', flushFn1);
    registry.register('sheet2', flushFn2);

    const ok = await registry.flushAll();

    expect(ok).toBe(true);
    expect(flushFn1).toHaveBeenCalledTimes(1);
    expect(flushFn2).toHaveBeenCalledTimes(1);
    expect(registry.isDirty()).toBe(false);
    expect(registry.pendingCount()).toBe(0);
  });

  it('deve retornar false em flushAll se algum flush falhar', async () => {
    const registry = new PendingSaveRegistry();
    const flushFn1 = vi.fn().mockResolvedValue(undefined);
    const flushFn2 = vi.fn().mockRejectedValue(new Error('falha ao gravar'));

    registry.register('sheet1', flushFn1);
    registry.register('sheet2', flushFn2);

    const ok = await registry.flushAll();

    expect(ok).toBe(false);
    expect(flushFn1).toHaveBeenCalledTimes(1);
    expect(flushFn2).toHaveBeenCalledTimes(1);
  });

  it('deve retornar true em flushAll quando não há registros', async () => {
    const registry = new PendingSaveRegistry();
    const ok = await registry.flushAll();
    expect(ok).toBe(true);
  });

  it('deve remover registro com unregister', () => {
    const registry = new PendingSaveRegistry();
    const flushFn = vi.fn().mockResolvedValue(undefined);

    registry.register('sheet1', flushFn);
    expect(registry.isDirty()).toBe(true);

    registry.unregister('sheet1');
    expect(registry.isDirty()).toBe(false);
    expect(registry.pendingCount()).toBe(0);
  });

  it('deve marcar como sujo com markDirty', () => {
    const registry = new PendingSaveRegistry();
    registry.markDirty();
    expect(registry.isDirty()).toBe(true);
  });

  it('deve marcar como limpo com markClean quando não há registros', () => {
    const registry = new PendingSaveRegistry();
    registry.markClean();
    expect(registry.isDirty()).toBe(false);
  });

  it('deve funcionar como singleton com getPendingSaveRegistry', () => {
    destroyPendingSaveRegistry();
    const r1 = getPendingSaveRegistry();
    const r2 = getPendingSaveRegistry();
    expect(r1).toBe(r2);
  });
});

/* ============================================================================
   DungeonMaster — Pending Save Registry (Passo 45/50)
   Registro centralizado de autosaves pendentes para flush determinístico
   antes do encerramento da janela. Evita perda de dados em canvas,
   planilhas, fichas e wikis quando o usuário fecha o aplicativo antes do
   timer de debounce disparar.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Tipo de uma função de flush que grava dados pendentes no banco.
   -------------------------------------------------------------------------- */

export type FlushFn = () => Promise<void>;

/* --------------------------------------------------------------------------
   PendingSaveRegistry.
   -------------------------------------------------------------------------- */

export class PendingSaveRegistry {
  private flushes: Map<string, FlushFn> = new Map();
  private dirty = false;

  /* --------------------------------------------------------------------------
     Registra uma função de flush para um módulo/editor.
     Se já existir uma para a mesma chave, substitui.
     -------------------------------------------------------------------------- */

  register(key: string, flushFn: FlushFn): void {
    this.flushes.set(key, flushFn);
    this.dirty = true;
  }

  /* --------------------------------------------------------------------------
     Remove o registro de um módulo/editor (chamado quando ele é desmontado
     ou quando suas alterações são salvas com sucesso).
     -------------------------------------------------------------------------- */

  unregister(key: string): void {
    this.flushes.delete(key);
    this.dirty = this.flushes.size > 0;
  }

  /* --------------------------------------------------------------------------
     Marca como sujo (ex: após uma edição local ainda não flushada).
     -------------------------------------------------------------------------- */

  markDirty(): void {
    this.dirty = true;
  }

  /* --------------------------------------------------------------------------
     Marca como limpo (ex: após flush bem-sucedido).
     -------------------------------------------------------------------------- */

  markClean(): void {
    this.dirty = this.flushes.size > 0;
  }

  /* --------------------------------------------------------------------------
     Retorna true se há alguma alteração pendente não persistida.
     -------------------------------------------------------------------------- */

  isDirty(): boolean {
    return this.dirty;
  }

  /* --------------------------------------------------------------------------
     Retorna o número de registros pendentes.
     -------------------------------------------------------------------------- */

  pendingCount(): number {
    return this.flushes.size;
  }

  /* --------------------------------------------------------------------------
     Executa todos os flushes registrados e aguarda sua conclusão.
     Retorna true se todos tiveram sucesso, false se algum falhou.
     -------------------------------------------------------------------------- */

  async flushAll(): Promise<boolean> {
    if (this.flushes.size === 0) {
      this.dirty = false;
      return true;
    }

    const results = await Promise.allSettled(
      Array.from(this.flushes.entries()).map(([, fn]) => fn())
    );

    const allOk = results.every((r) => r.status === 'fulfilled');

    // Remove os que foram executados (sucesso ou falha, não tentamos novamente
    // aqui para evitar loop infinito; o módulo decide se re-registra).
    this.flushes.clear();
    this.dirty = false;

    return allOk;
  }

  /* --------------------------------------------------------------------------
     Retorna a lista de chaves pendentes (para diagnóstico/exibição).
     -------------------------------------------------------------------------- */

  pendingKeys(): string[] {
    return Array.from(this.flushes.keys());
  }
}

/* --------------------------------------------------------------------------
   Instância global (singleton) para uso em toda a aplicação.
   -------------------------------------------------------------------------- */

let globalPendingSaveRegistry: PendingSaveRegistry | null = null;

export function getPendingSaveRegistry(): PendingSaveRegistry {
  if (!globalPendingSaveRegistry) {
    globalPendingSaveRegistry = new PendingSaveRegistry();
  }
  return globalPendingSaveRegistry;
}

export function destroyPendingSaveRegistry(): void {
  globalPendingSaveRegistry = null;
}

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAppStore } from '@shared/store';
import { ipcClient, IPC_CMD_SYSTEM_HEALTH } from '@core';
import type { SystemInfo } from '@shared/types';
import { DesignSystemShowcase } from './showcase';

export function HomePage() {
  const { theme, setTheme } = useAppStore();
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const { data, isLoading, error } = useQuery<SystemInfo, Error>({
    queryKey: ['systemHealth'],
    queryFn: () => ipcClient<SystemInfo>(IPC_CMD_SYSTEM_HEALTH),
    retry: false,
  });

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  if (showcaseOpen) {
    return (
      <div className="dm-bg-obsidian dm-text-primary min-h-screen p-6">
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => setShowcaseOpen(false)}
            className="dm-text-muted hover:dm-text-primary hover:dm-bg-interactive rounded-md p-2 transition-colors"
            aria-label="Voltar à tela inicial"
          >
            ← Voltar
          </button>
          <h1 className="dm-font-display dm-text-2xl dm-text-primary">Design System Showcase</h1>
        </div>
        <DesignSystemShowcase />
      </div>
    );
  }

  return (
    <div className="dm-card mx-auto mt-10 max-w-2xl p-6 shadow-lg">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="dm-font-display dm-text-primary text-2xl font-bold tracking-tight">
          DungeonMaster
        </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="rounded border border-dm-border bg-dm-surface px-3 py-1.5 text-dm-text transition hover:bg-dm-accent hover:text-dm-bg"
          >
            Alternar tema ({theme === 'dark' ? 'Dark' : 'Light'})
          </button>
          <button
            onClick={() => setShowcaseOpen(true)}
            className="rounded border border-dm-border bg-dm-surface px-3 py-1.5 text-dm-text transition hover:bg-dm-accent hover:text-dm-bg"
          >
            Design System
          </button>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Verificação de ponte Rust ↔ React</h2>
        {isLoading ? (
          <p className="text-dm-muted">Consultando telemetria do backend Tauri...</p>
        ) : error ? (
          <div className="rounded border border-dm-danger bg-dm-danger/10 p-3 text-dm-danger">
            Erro na ponte IPC: {error.message}
          </div>
        ) : data ? (
          <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="dm-card p-4">
              <dt className="text-sm uppercase tracking-wider text-dm-muted">Versão do app</dt>
              <dd className="font-mono">{data.app_version}</dd>
            </div>
            <div className="dm-card p-4">
              <dt className="text-sm uppercase tracking-wider text-dm-muted">Arquitetura</dt>
              <dd className="font-mono">{data.os_arch}</dd>
            </div>
            <div className="dm-card p-4">
              <dt className="text-sm uppercase tracking-wider text-dm-muted">Sistema</dt>
              <dd className="font-mono">{data.os_family}</dd>
            </div>
            <div className="dm-card p-4">
              <dt className="text-sm uppercase tracking-wider text-dm-muted">Memória disponível</dt>
              <dd className="font-mono">{data.available_memory_mb} MB</dd>
            </div>
            <div className="dm-card p-4">
              <dt className="text-sm uppercase tracking-wider text-dm-muted">Runtime Tokio</dt>
              <dd
                className={`font-mono ${data.tokio_runtime ? 'text-dm-success' : 'text-dm-danger'}`}
              >
                {data.tokio_runtime ? 'ativo' : 'inativo'}
              </dd>
            </div>
          </dl>
        ) : null}
      </section>
    </div>
  );
}

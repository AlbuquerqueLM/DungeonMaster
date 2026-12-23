/* ============================================================================
   DungeonMaster — DiagnosticsTab (Passo 39/50)
   Aba de diagnóstico técnico e licenças open-source.
   ============================================================================ */

import { useState } from 'react';
import { useSettingsStore } from '../store';
import { Button } from '@shared/components/ui';

export function DiagnosticsTab() {
  const { diagnostics, isLoadingDiagnostics, fetchDiagnostics } = useSettingsStore((s) => ({
    diagnostics: s.diagnostics,
    isLoadingDiagnostics: s.isLoadingDiagnostics,
    fetchDiagnostics: s.fetchDiagnostics,
  }));

  const [showLicenses, setShowLicenses] = useState(false);

  const LICENSES = [
    { name: 'Game-icons.net', license: 'CC BY 3.0', url: 'https://game-icons.net/' },
    {
      name: 'RPG-Awesome',
      license: 'BSD-2-Clause',
      url: 'https://github.com/steampunkette/RPG-Awesome',
    },
    { name: 'Tabler Icons', license: 'MIT', url: 'https://tabler-icons.io/' },
    { name: 'Lucide', license: 'ISC', url: 'https://lucide.dev/' },
    { name: 'PixiJS', license: 'MIT', url: 'https://pixijs.com/' },
    { name: 'Tauri', license: 'MIT/Apache-2.0', url: 'https://tauri.app/' },
    { name: 'React', license: 'MIT', url: 'https://react.dev/' },
    { name: 'Zustand', license: 'MIT', url: 'https://zustand-demo.pmnd.rs/' },
    { name: 'SQLx', license: 'MIT/Apache-2.0', url: 'https://github.com/launchbadge/sqlx' },
    { name: 'Tokio', license: 'MIT/Apache-2.0', url: 'https://tokio.rs/' },
  ];

  return (
    <div className="space-y-6">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Telemetria Técnica</span>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between rounded border border-[#2d2d3a] bg-[#17171e] p-2">
          <span className="text-xs text-dm-muted">Versão do Build</span>
          <span className="text-dm-primary font-mono text-xs">
            {diagnostics?.build_version || '—'}
          </span>
        </div>
        <div className="flex justify-between rounded border border-[#2d2d3a] bg-[#17171e] p-2">
          <span className="text-xs text-dm-muted">Caminho de Instalação</span>
          <span className="truncate font-mono text-xs text-dm-muted">
            {diagnostics?.install_path || '—'}
          </span>
        </div>
        <div className="flex justify-between rounded border border-[#2d2d3a] bg-[#17171e] p-2">
          <span className="text-xs text-dm-muted">Pasta de Dados</span>
          <span className="truncate font-mono text-xs text-dm-muted">
            {diagnostics?.data_path || '—'}
          </span>
        </div>
        <div className="flex justify-between rounded border border-[#2d2d3a] bg-[#17171e] p-2">
          <span className="text-xs text-dm-muted">Caminho do Banco</span>
          <span className="truncate font-mono text-xs text-dm-muted">
            {diagnostics?.db_path || '—'}
          </span>
        </div>
        <div className="flex justify-between rounded border border-[#2d2d3a] bg-[#17171e] p-2">
          <span className="text-xs text-dm-muted">Modo WAL do SQLite</span>
          <span className="font-mono text-xs text-dm-muted">
            {diagnostics?.sqlite_wal_mode || '—'}
          </span>
        </div>
        <div className="flex justify-between rounded border border-[#2d2d3a] bg-[#17171e] p-2">
          <span className="text-xs text-dm-muted">Última Migração</span>
          <span className="font-mono text-xs text-dm-muted">
            {diagnostics?.last_migration_version || '—'}
          </span>
        </div>
        <div className="flex justify-between rounded border border-[#2d2d3a] bg-[#17171e] p-2">
          <span className="text-xs text-dm-muted">Tamanho do Banco</span>
          <span className="font-mono text-xs text-dm-muted">
            {(diagnostics?.db_size_bytes || 0) / 1024 / 1024} MB
          </span>
        </div>
        <div className="flex justify-between rounded border border-[#2d2d3a] bg-[#17171e] p-2">
          <span className="text-xs text-dm-muted">Backups Disponíveis</span>
          <span className="font-mono text-xs text-dm-muted">
            {diagnostics?.available_backups || 0}
          </span>
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={fetchDiagnostics}
          disabled={isLoadingDiagnostics}
        >
          {isLoadingDiagnostics ? 'Carregando…' : 'Atualizar Diagnóstico'}
        </Button>
      </div>

      <div className="mt-6 border-t border-[#2d2d3a] pt-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="text-dm-primary text-sm font-semibold">Licenças Open-Source</span>
          <Button variant="ghost" size="sm" onClick={() => setShowLicenses(!showLicenses)}>
            {showLicenses ? 'Ocultar' : 'Mostrar'}
          </Button>
        </div>

        {showLicenses && (
          <div className="space-y-1 rounded border border-[#2d2d3a] bg-[#17171e] p-3 text-xs">
            {LICENSES.map((lic) => (
              <div key={lic.name} className="flex justify-between">
                <span className="text-dm-muted">{lic.name}</span>
                <span className="text-dm-primary font-mono">{lic.license}</span>
              </div>
            ))}
            <div className="mt-2 border-t border-[#2d2d3a] pt-2">
              <span className="text-[10px] text-dm-muted">
                Todos os ativos de ícones estão sob suas respectivas licenças. Consulte os sites
                oficiais para termos completos.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DiagnosticsTab;

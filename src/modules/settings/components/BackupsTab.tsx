/* ============================================================================
   DungeonMaster — BackupsTab (Passo 39/50)
   Aba de Backups & Armazenamento: caminho da pasta AppData, tamanho do banco
   SQLite, lista de backups, botões de criar/restaurar e limpeza de órfãos.
   ============================================================================ */

import { useState } from 'react';
import { Button } from '@shared/components/ui';
import { Badge } from '@shared/components/ui/Badge';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import { useSettingsStore } from '../store';

export function BackupsTab() {
  const {
    isScanningOrphanMedia,
    orphanScanResult,
    clearOrphanScanResult,
    scanOrphanMedia,
    createBackup,
    restoreBackup,
    deleteBackup,
  } = useSettingsStore((s) => ({
    isScanningOrphanMedia: s.isScanningOrphanMedia,
    orphanScanResult: s.orphanScanResult,
    clearOrphanScanResult: s.clearOrphanScanResult,
    scanOrphanMedia: s.scanOrphanMedia,
    createBackup: s.createBackup,
    restoreBackup: s.restoreBackup,
    deleteBackup: s.deleteBackup,
  }));

  const [scanDryRun, setScanDryRun] = useState(false);

  const sampleBackups = [
    {
      filename: 'dm_backup_20261220_001.zip',
      size_bytes: 15432109,
      created_at: '2026-12-20 03:00:00',
      sha256: 'a1b2c3d4...',
    },
    {
      filename: 'dm_backup_20261219_001.zip',
      size_bytes: 14890234,
      created_at: '2026-12-19 03:00:00',
      sha256: 'e5f6a7b8...',
    },
  ];

  const handleScanOrphan = async () => {
    await scanOrphanMedia(scanDryRun);
  };

  return (
    <div className="space-y-6">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Pasta de Dados</span>
      </div>
      <div className="flex items-center gap-2 rounded border border-[#2d2d3a] bg-[#17171e] p-3">
        <span className="truncate text-xs text-dm-muted">%LOCALAPPDATA%\\DungeonMaster\\Data</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            /* abrir pasta */
          }}
        >
          Abrir no Explorer
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded border border-[#2d2d3a] bg-[#17171e] p-3">
          <span className="text-[10px] text-dm-muted">Banco SQLite (WAL)</span>
          <span className="text-dm-primary font-mono text-sm">— MB</span>
        </div>
        <div className="rounded border border-[#2d2d3a] bg-[#17171e] p-3">
          <span className="text-[10px] text-dm-muted">Pasta /media/</span>
          <span className="text-dm-primary font-mono text-sm">— MB</span>
        </div>
        <div className="rounded border border-[#2d2d3a] bg-[#17171e] p-3">
          <span className="text-[10px] text-dm-muted">Backups Disponíveis</span>
          <span className="font-mono text-sm text-dm-accent-emerald">{sampleBackups.length}</span>
        </div>
      </div>

      <div className="mb-2 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Gerenciador de Backups</span>
      </div>
      <div className="space-y-2">
        {sampleBackups.map((b) => (
          <div
            key={b.filename}
            className="flex items-center justify-between rounded border border-[#2d2d3a] bg-[#17171e] p-2"
          >
            <div className="flex items-center gap-2">
              <RpgIcon name="game-icons:safe" size={16} className="text-dm-muted" />
              <span className="text-dm-primary truncate text-xs">{b.filename}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-dm-muted">
                {(b.size_bytes / 1024 / 1024).toFixed(2)} MB
              </span>
              <Badge variant="slate" className="text-[10px]">
                {b.created_at.split(' ')[0]}
              </Badge>
              <Button variant="outline" size="sm" onClick={() => restoreBackup(b.filename)}>
                Restaurar
              </Button>
              <Button variant="ghost" size="sm" onClick={() => deleteBackup(b.filename)}>
                Excluir
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Limpeza de Mídia Órfã</span>
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={scanDryRun}
            onChange={(e) => setScanDryRun(e.target.checked)}
            className="rounded border-dm-border bg-dm-bg-interactive text-dm-accent-gold focus:ring-dm-accent-gold"
          />
          <label className="text-dm-primary cursor-pointer text-xs">
            Modo Dry Run (apenas listar, não remover)
          </label>
        </div>
        <Button
          variant={isScanningOrphanMedia ? 'outline' : 'danger-crimson'}
          size="sm"
          onClick={handleScanOrphan}
          disabled={isScanningOrphanMedia}
          leftIcon="🗑️"
        >
          {isScanningOrphanMedia ? 'Escaneando…' : 'Analisar / Limpar Arquivos Órfãos'}
        </Button>
        {orphanScanResult && (
          <div className="mt-2 rounded border border-[#2d2d3a] bg-[#1a1a1a] p-3">
            <span className="text-[10px] text-dm-muted">
              {orphanScanResult.orphan_count} arquivo(s) órfão(s) encontrado(s). Espaço:
              {(orphanScanResult.bytes_recoverable / 1024 / 1024).toFixed(2)} MB
            </span>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={clearOrphanScanResult}
          disabled={!orphanScanResult}
        >
          Limpar Resultado
        </Button>
      </div>

      <div className="mt-4 flex justify-end">
        <Button variant="primary-gold" size="sm" onClick={createBackup}>
          Criar Backup Manual Agora
        </Button>
      </div>
    </div>
  );
}

export default BackupsTab;

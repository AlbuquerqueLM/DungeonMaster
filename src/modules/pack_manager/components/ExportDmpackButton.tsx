/* ============================================================================
   DungeonMaster — Botão de Exportar Campanha (.dmpack) (Passo 41/50)
   Dispara um input de destino e executa export_campaign_dmpack via IPC.
   ============================================================================ */

import { Button } from '@shared/components/ui';
import { exportCampaignDmpack } from '../ipc';
import { usePackManagerStore } from '../store';
import { useCallback, useRef, useState } from 'react';

interface ExportDmpackButtonProps {
  campaignId: string;
  campaignName: string;
}

export function ExportDmpackButton({ campaignId, campaignName }: ExportDmpackButtonProps) {
  const { startOperation, setError, completeOperation, resetOperation } =
    usePackManagerStore();
  const [destinationPath, setDestinationPath] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = useCallback(async () => {
    if (!destinationPath) {
      // Abre input de ficheiro oculto para escolher destino (simula "Salvar como")
      fileInputRef.current?.click();
      return;
    }

    resetOperation();
    startOperation();

    try {
      const response = await exportCampaignDmpack({
        campaign_id: campaignId,
        destination_file_path: destinationPath,
      });

      if (response.success) {
        completeOperation(response);
        setDestinationPath('');
      } else {
        setError(response.message);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido ao exportar.';
      setError(message);
    }
  }, [campaignId, campaignName, destinationPath, resetOperation, startOperation, setError, completeOperation]);

  const handleFileChoose = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Usa o caminho do ficheiro selecionado como destino (ou o diretório pai)
      setDestinationPath((file as any).path);
    }
    event.target.value = '';
  }, []);

  const running = usePackManagerStore.getState().operation.running;

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={handleExport}
        leftIcon="📦"
        disabled={running}
        title="Exportar campanha para .dmpack"
      >
        Exportar (.dmpack)
      </Button>
      {running && (
        <span className="dm-text-xs dm-text-muted animate-pulse">Compactando…</span>
      )}
      <input
        ref={fileInputRef}
        type="file"
        {...{ webkitdirectory: true } as any}
        onChange={handleFileChoose}
        className="hidden"
      />
      {destinationPath && (
        <span className="dm-text-xs dm-text-muted truncate max-w-xs" title={destinationPath}>
          📁 {destinationPath.split(/[/\\]/).pop() ?? destinationPath}
        </span>
      )}
    </div>
  );
}

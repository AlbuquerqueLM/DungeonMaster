/* ============================================================================
   DungeonMaster — Modal de Inspeção e Importação .dmpack (Passo 41/50)
   Permite selecionar um ficheiro .dmpack, inspecionar metadados, personalizar
   o nome da campanha e importar com remapeamento de UUIDs.
   ============================================================================ */

import { useEffect, useRef, useState, useCallback } from 'react';
import { Button, Modal } from '@shared/components/ui';
import {
  inspectDmpackFile,
  importCampaignDmpack,
  listenDmpackProgress,
  type DmpackProgressEvent,
} from '../ipc';
import { usePackManagerStore } from '../store';
import type { DmpackInspectResult } from '../types';

interface TauriFile extends File {
  path: string;
}

interface ImportDmpackModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (newCampaignId: string) => void;
}

export function ImportDmpackModal({ open, onClose, onImported }: ImportDmpackModalProps) {
  const {
    operation,
    startOperation,
    updateProgress,
    setError,
    completeOperation,
    resetOperation,
    setOperationKind,
  } = usePackManagerStore();

  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [inspectResult, setInspectResult] = useState<DmpackInspectResult | null>(null);
  const [customName, setCustomName] = useState('');
  const [stage, setStage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const progressRef = useRef<number>(0);

  useEffect(() => {
    if (!open) {
      setSelectedFile(null);
      setFileName('');
      setInspectResult(null);
      setCustomName('');
      setStage('');
      progressRef.current = 0;
      resetOperation();
    }
  }, [open, resetOperation]);

  // Ouve eventos de progresso do backend
  useEffect(() => {
    let unlisten: (() => void) | null = null;
    const init = async () => {
      unlisten = await listenDmpackProgress((event: DmpackProgressEvent) => {
        progressRef.current = event.percentage;
        setStage(event.stage);
        updateProgress(event.percentage, event.stage, event.message);
      });
    };
    init();
    return () => {
      if (unlisten) unlisten();
    };
  }, [updateProgress]);

  const handleSelectFile = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const path = (file as TauriFile).path;
      setFileName(file.name);
      setSelectedFile(path);
      setInspectResult(null);
      setCustomName('');
      event.target.value = '';

      try {
        const response = await inspectDmpackFile({ file_path: path });
        if (response.success && response.inspect) {
          const insp = response.inspect;
          setInspectResult(insp);
          setCustomName(insp.campaign_name);
          if (!insp.compatible) {
            setError?.(insp.compatibility_message ?? 'Versão do pacote incompatível.');
          }
        } else {
          setError?.(response.message);
        }
      } catch (err) {
        setError?.(err instanceof Error ? err.message : 'Erro ao inspecionar pacote.');
      }
    },
    [setError]
  );

  const handleImport = useCallback(async () => {
    if (!selectedFile) return;

    resetOperation();
    startOperation();
    setOperationKind('IMPORT');

    try {
      const response = await importCampaignDmpack({
        file_path: selectedFile,
        custom_campaign_name: customName || null,
      });

      if (response.success && response.new_campaign_id) {
        completeOperation(response);
        onImported(response.new_campaign_id);
        onClose();
      } else {
        setError(response.message);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido ao importar.';
      setError(message);
    }
  }, [
    selectedFile,
    customName,
    resetOperation,
    startOperation,
    setOperationKind,
    setError,
    completeOperation,
    onImported,
    onClose,
  ]);

  const canImport = !!selectedFile && !!inspectResult?.compatible && !operation.running;

  if (!open) return null;

  return (
    <Modal open={open} onClose={onClose} title="Importar Campanha (.dmpack)">
      {!selectedFile ? (
        // Passo 1: Selecionar ficheiro
        <div className="flex flex-col gap-4 py-4">
          <div className="dm-bg-slate dm-border-subtle rounded-lg border p-6 text-center">
            <div className="dm-bg-elevated dm-border-subtle mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border">
              <span className="dm-accent-gold text-xl">📦</span>
            </div>
            <h3 className="dm-font-display dm-text-lg dm-text-primary mb-2">
              Selecionar ficheiro .dmpack
            </h3>
            <p className="dm-text-sm dm-text-muted mb-6">
              Escolha um ficheiro de empacotamento de campanha exportado pelo DungeonMaster para
              importá-lo nesta instalação.
            </p>
            <Button variant="primary-gold" onClick={handleSelectFile} leftIcon="📂">
              Escolher ficheiro .dmpack
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".dmpack"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>
      ) : inspectResult ? (
        // Passo 2: Revisar metadados e importar
        <div className="flex flex-col gap-4 py-4">
          <div className="dm-bg-slate dm-border-subtle rounded-lg border p-4">
            <div className="mb-2 flex items-center gap-3">
              <span className="dm-text-xs dm-font-mono">{fileName}</span>
              {inspectResult.compatible ? (
                <span className="dm-text-xs dm-text-emerald">✓ Válido</span>
              ) : (
                <span className="dm-text-xs dm-text-danger">✗ Incompatível</span>
              )}
            </div>
            <div className="grid gap-2 text-sm">
              <div className="dm-text-muted">Nome da campanha:</div>
              <div className="dm-text-primary">{inspectResult.campaign_name}</div>
              <div className="dm-text-muted">Sistema:</div>
              <div className="dm-text-primary">{inspectResult.system_type}</div>
              <div className="dm-text-muted">Narrador:</div>
              <div className="dm-text-primary">{inspectResult.narrator}</div>
              <div className="dm-text-muted">Tamanho:</div>
              <div className="dm-text-primary">
                {(inspectResult.total_size_bytes / 1024 / 1024).toFixed(2)} MB
              </div>
              <div className="dm-text-muted">Entidades:</div>
              <div className="dm-text-primary">
                {inspectResult.entity_counts.character_sheets} fichas •
                {inspectResult.entity_counts.npcs} NPCs •{inspectResult.entity_counts.locations}{' '}
                lugares •{inspectResult.entity_counts.maps} mapas •
                {inspectResult.entity_counts.quests} missões •{inspectResult.entity_counts.battles}{' '}
                batalhas
              </div>
            </div>

            {!inspectResult.compatible && inspectResult.compatibility_message && (
              <div className="dm-bg-danger dm-text-danger-xs dm-border-subtle mt-2 rounded border p-2 text-xs">
                {inspectResult.compatibility_message}
              </div>
            )}
          </div>

          <div className="dm-bg-slate dm-border-subtle rounded-lg border p-4">
            <div className="mb-3">
              <label className="dm-block dm-text-xs dm-text-muted mb-1">
                Nome personalizado (opcional)
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={inspectResult.campaign_name}
                className="dm-bg-obsidian dm-border-subtle dm-text-primary focus:dm-border-gold w-full rounded border px-3 py-2"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setSelectedFile(null)}>
              Escolher outro ficheiro
            </Button>
            <Button
              variant="primary-gold"
              onClick={handleImport}
              disabled={!canImport}
              leftIcon="📥"
            >
              {operation.running ? 'Importando…' : 'Importar Campanha'}
            </Button>
          </div>
        </div>
      ) : (
        // Passo 3: Progresso
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="dm-bg-slate dm-border-subtle w-full rounded-lg border p-6 text-center">
            <div className="dm-text-xs dm-font-mono dm-text-muted mb-1">
              {stage || 'Preparando…'}
            </div>
            <div className="mb-4 h-2 w-full rounded-full bg-dm-border">
              <div
                className="bg-dm-gold h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.max(progressRef.current, operation.progress)}%` }}
              />
            </div>
            <div className="dm-text-sm dm-text-primary">
              {Math.max(progressRef.current, operation.progress)}% concluído
            </div>
            <div className="dm-text-xs dm-text-muted mt-1">{operation.message}</div>
          </div>

          {operation.error && (
            <div className="dm-bg-danger dm-text-danger-xs dm-border-subtle rounded border p-3">
              {operation.error}
            </div>
          )}

          <div className="flex justify-end">
            <Button variant="ghost" onClick={onClose}>
              Fechar
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ============================================================================
   DungeonMaster — SendImagesPage (Passo 36/50)
   Cabine de controle do narrador para projetar ilustrações, handouts,
   retratos de vilões e cartas diretamente na Visão do Espectador e em todos
   os navegadores conectados na Live.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import { useSendImagesStore } from '../store';
import { Button, Select, Input, Panel, Card } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type {
  LiveImageOverlayConfigDto,
  LiveImageTransitionType,
  LiveImageDisplayMode,
  RecentHandoutEntry,
} from '../types';
import { DEFAULT_IMAGE_OVERLAY_CONFIG, DURATION_PRESETS, TRANSITION_OPTIONS } from '../types';

interface FileDropResult {
  path: string;
  preview: string;
  name: string;
}

export function SendImagesPage() {
  const { activeCampaignId } = useCampaignStore();
  const {
    activeOverlay,
    recentHandouts,
    isLoading,
    error,
    countdownSeconds,
    setLoading,
    setError,
    clearError,
    setActiveOverlay,
    setCountdown,
    pushLiveImageOverlay: pushOverlay,
    clearLiveImageOverlay: clearOverlay,
    fetchRecentHandouts,
    replayHandout,
  } = useSendImagesStore((s) => ({
    activeOverlay: s.activeOverlay,
    recentHandouts: s.recentHandouts,
    isLoading: s.isLoading,
    error: s.error,
    countdownSeconds: s.countdownSeconds,
    setLoading: s.setLoading,
    setError: s.setError,
    clearError: s.clearError,
    setActiveOverlay: s.setActiveOverlay,
    setCountdown: s.setCountdown,
    pushLiveImageOverlay: s.pushLiveImageOverlay,
    clearLiveImageOverlay: s.clearLiveImageOverlay,
    fetchRecentHandouts: s.fetchRecentHandouts,
    replayHandout: s.replayHandout,
  }));

  const [selectedFile, setSelectedFile] = useState<FileDropResult | null>(null);
  const [isDropActive, setIsDropActive] = useState(false);
  const [showCampaignSource, setShowCampaignSource] = useState(false);

  const [config, setConfig] = useState<LiveImageOverlayConfigDto>({
    ...DEFAULT_IMAGE_OVERLAY_CONFIG,
  });

  useEffect(() => {
    if (activeCampaignId) {
      fetchRecentHandouts(activeCampaignId);
    }
  }, [activeCampaignId, fetchRecentHandouts]);

  useEffect(() => {
    if (error) {
      // Erro será exibido inline; não abre drawer.
    }
  }, [error]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDropActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDropActive(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDropActive(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Por favor, selecione apenas arquivos de imagem.');
      return;
    }
    setLoading(true);
    try {
      await file.arrayBuffer();
      // Em ambiente Tauri, o caminho real do arquivo é obtido via diálogo nativo.
      // Aqui usamos o preview local; o path será resolvido pelo backend via diálogo.
      const preview = URL.createObjectURL(file);
      setSelectedFile({
        path: file.name,
        preview,
        name: file.name,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao ler arquivo');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectFromCampaign = (handout: RecentHandoutEntry) => {
    setSelectedFile(null);
    setConfig({
      ...DEFAULT_IMAGE_OVERLAY_CONFIG,
      title_caption: handout.title_caption,
    });
    void replayHandout(handout);
    setShowCampaignSource(false);
  };

  const handleProjectNow = async () => {
    setError(null);
    await pushOverlay({
      file_path: selectedFile ? selectedFile.path : undefined,
      media_path: undefined,
      overlay_id: undefined,
      config,
    });
  };

  const handleRemoveOverlay = async () => {
    if (activeOverlay) {
      await clearOverlay(activeOverlay.overlay_id);
    }
    setSelectedFile(null);
    setActiveOverlay(null);
    setCountdown(null);
  };

  const handleConfigChange = (
    key: keyof LiveImageOverlayConfigDto,
    value: LiveImageOverlayConfigDto[keyof LiveImageOverlayConfigDto]
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleTransitionSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    handleConfigChange('transition_type', e.target.value as LiveImageTransitionType);
  };

  const handleDurationSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const mode = e.target.value as LiveImageDisplayMode;
    handleConfigChange('display_mode', mode);
    if (mode === 'TIMED') {
      handleConfigChange('duration_seconds', config.duration_seconds ?? 10);
    } else {
      handleConfigChange('duration_seconds', undefined);
    }
  };

  const handleDurationPreset = (seconds: number) => {
    handleConfigChange('display_mode', 'TIMED');
    handleConfigChange('duration_seconds', seconds);
  };

  const handleBackdropChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleConfigChange('backdrop_opacity', parseFloat(e.target.value) || 0);
  };

  const handleCaptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleConfigChange('title_caption', e.target.value || undefined);
  };

  if (!activeCampaignId) {
    return (
      <Card className="mx-auto mt-10 max-w-2xl p-6 text-center">
        <div className="mb-4 flex items-center justify-center gap-2">
          <RpgIcon name="game-icons:alert" size={24} className="text-dm-accent-crimson" />
          <span className="text-sm font-semibold text-dm-accent-crimson">
            Campanha não selecionada
          </span>
        </div>
        <p className="text-sm text-dm-muted">
          Selecione uma campanha para iniciar o envio de imagens ao vivo.
        </p>
      </Card>
    );
  }

  const isTimed = config.display_mode === 'TIMED';

  return (
    <div className="dm-bg-obsidian dm-border-subtle flex h-full flex-col gap-4 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Enviar Imagens ao Vivo</h2>
          <p className="text-sm text-dm-muted">
            Projeção de ilustrações, handouts e retratos para a Visão do Espectador e navegadores
            conectados na Live.
          </p>
        </div>
        <Button variant="ghost" onClick={clearError} disabled={!error}>
          Limpar erro
        </Button>
      </div>

      <Panel className="bg-dm-elevated border border-dm-border p-4">
        <div className="mb-3 flex items-center gap-2">
          <RpgIcon name="game-icons:image" size={20} className="text-dm-accent-gold" />
          <span className="text-dm-primary text-sm font-semibold">Seleção de Imagem</span>
        </div>

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={[
            'flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition-colors',
            isDropActive
              ? 'bg-dm-accent-gold/10 border-dm-accent-gold'
              : 'border-dm-border-subtle hover:border-dm-border hover:bg-dm-bg-interactive',
            'cursor-pointer',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <RpgIcon name="game-icons:cloud-upload" size={48} className="mb-3 text-dm-muted/40" />
          <p className="text-sm text-dm-muted">Arraste uma imagem aqui ou clique para selecionar</p>
          <Button variant="outline" size="sm">
            Escolher Arquivo do Computador
          </Button>

          {showCampaignSource && (
            <div className="mt-4 border-t border-dm-border-subtle pt-4">
              <p className="mb-2 text-xs text-dm-muted">Escolha do acervo da campanha:</p>
              <div className="grid grid-cols-2 gap-2">
                {recentHandouts.slice(0, 6).map((h) => (
                  <Button
                    key={h.overlay_id}
                    variant="outline"
                    size="sm"
                    onClick={() => handleSelectFromCampaign(h)}
                    className="w-full text-left text-xs"
                  >
                    {h.title_caption || 'Handout sem título'}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCampaignSource(!showCampaignSource)}
          >
            {showCampaignSource ? 'Ocultar Acervo' : 'Escolher do Acervo (NPCs / Lugares / Mapas)'}
          </Button>
          {selectedFile && (
            <div className="flex items-center gap-3">
              <img
                src={selectedFile.preview}
                alt="preview"
                className="h-16 w-16 rounded border border-[#2d2d3a] object-cover"
              />
              <div>
                <p className="max-w-[200px] truncate text-xs text-dm-muted">{selectedFile.name}</p>
                <Button variant="ghost" size="sm" onClick={() => setSelectedFile(null)}>
                  Remover
                </Button>
              </div>
            </div>
          )}
        </div>
      </Panel>

      <Panel className="bg-dm-elevated flex-1 border border-dm-border p-4">
        <div className="mb-3 flex items-center gap-2">
          <RpgIcon name="game-icons:theater-masks" size={20} className="text-dm-accent-gold" />
          <span className="text-dm-primary text-sm font-semibold">
            Direção de Efeito Cinematográfico
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs text-dm-muted">Transição</span>
              <span className="text-[10px] text-dm-muted">{config.transition_duration_ms}ms</span>
            </div>
            <Select
              value={config.transition_type}
              onChange={handleTransitionSelect}
              className="w-full text-xs"
            >
              {TRANSITION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
            <div className="mb-2 text-xs text-dm-muted">Velocidade da Transição</div>
            <Input
              type="number"
              value={String(config.transition_duration_ms)}
              onChange={(e) =>
                handleConfigChange('transition_duration_ms', parseInt(e.target.value) || 600)
              }
              className="w-full text-xs"
            />
          </div>

          <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
            <div className="mb-2 text-xs text-dm-muted">Escurecimento de Fundo</div>
            <Input
              type="range"
              min="0"
              max="0.95"
              step="0.05"
              value={String(config.backdrop_opacity)}
              onChange={handleBackdropChange}
              className="w-full text-xs"
            />
            <p className="text-[10px] text-dm-muted">
              {Math.round(config.backdrop_opacity * 100)}% opacidade
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
            <div className="mb-2 text-xs text-dm-muted">Legenda (opcional)</div>
            <Input
              type="text"
              placeholder="Ex: O Selo Real de Cormyr"
              value={config.title_caption ?? ''}
              onChange={handleCaptionChange}
              className="w-full text-xs"
            />
          </div>

          <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs text-dm-muted">Modo de Exibição</span>
              <span
                className={`text-[10px] ${isTimed ? 'text-dm-accent-emerald' : 'text-dm-muted'}`}
              >
                {isTimed ? 'Temporizado' : 'Manual'}
              </span>
            </div>
            <Select
              value={config.display_mode}
              onChange={handleDurationSelect}
              className="w-full text-xs"
            >
              <option value="MANUAL">Manual (até eu remover)</option>
              <option value="TIMED">Temporizado (fecha automaticamente)</option>
            </Select>

            {isTimed && (
              <div className="mt-3 flex gap-2">
                {DURATION_PRESETS.map((preset) => (
                  <Button
                    key={preset.seconds}
                    variant="outline"
                    size="sm"
                    onClick={() => handleDurationPreset(preset.seconds)}
                    className="flex-1 text-xs"
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-col justify-end gap-3 sm:flex-row">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRemoveOverlay}
            disabled={!activeOverlay || isLoading}
          >
            {activeOverlay ? 'Remover Projeção Ativa' : 'Nenhuma Projeção'}
          </Button>
          <Button variant="primary-gold" size="md" onClick={handleProjectNow} disabled={isLoading}>
            {isLoading ? 'Projetando…' : 'Projetar na Tela Agora'}
          </Button>
        </div>
      </Panel>

      {activeOverlay && (
        <div className="mt-4 rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-dm-primary text-xs font-semibold">Projeção Ativa</span>
            <span className="text-[10px] text-dm-accent-emerald">Ao Vivo</span>
          </div>
          <div className="flex items-center gap-3">
            <img
              src={activeOverlay.media_path}
              alt="preview"
              className="h-20 w-20 rounded border border-[#2d2d3a] object-cover"
            />
            <div className="flex-1">
              <p className="truncate text-xs text-dm-muted">
                {activeOverlay.config.title_caption ?? 'Sem legenda'}
              </p>
              <p className="text-[10px] text-dm-muted">
                {activeOverlay.config.transition_type} • {activeOverlay.config.display_mode}
              </p>
            </div>
            {isTimed && countdownSeconds !== null && (
              <span className="text-[10px] text-dm-accent-crimson">{countdownSeconds}s</span>
            )}
          </div>
        </div>
      )}

      {recentHandouts.length > 0 && (
        <Panel className="bg-dm-elevated border border-dm-border p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-dm-primary text-sm font-semibold">Handouts Recentes</span>
            <span className="text-xs text-dm-muted">{recentHandouts.length} enviados</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {recentHandouts.slice(0, 12).map((h) => (
              <Button
                key={h.overlay_id}
                variant="ghost"
                size="sm"
                onClick={() => handleSelectFromCampaign(h)}
                className="w-full p-2 text-left text-xs"
              >
                <div className="flex items-center gap-2">
                  <RpgIcon name="game-icons:image" size={14} className="text-dm-muted" />
                  <span className="truncate">{h.title_caption || 'Handout'}</span>
                </div>
              </Button>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

export default SendImagesPage;

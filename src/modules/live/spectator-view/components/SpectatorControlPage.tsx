/* ============================================================================
   DungeonMaster — SpectatorControlPage (Passo 34/50)
   Painel de controle da Visão do Espectador na janela principal do narrador.
   Permite abrir/fechar a janela secundária, escolher monitor de destino,
   definir a cena projetada e monitorar o retorno ao vivo.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { useSpectatorStore } from '../store';
import { Button, Select, Badge, Panel, Card, EmptyState } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { ProjectionScene } from '../types';

export function SpectatorControlPage() {
  const {
    isOpen,
    monitorIndex,
    availableMonitors,
    projectionConfig,
    isLoading,
    error,
    setProjectionConfig,
    openSpectatorWindow,
    closeSpectatorWindow,
    fetchSpectatorWindowStatus,
    setLiveProjectionConfig,
    clearError,
  } = useSpectatorStore((s) => ({
    isOpen: s.isOpen,
    monitorIndex: s.monitorIndex,
    availableMonitors: s.availableMonitors,
    projectionConfig: s.projectionConfig,
    isLoading: s.isLoading,
    error: s.error,
    setProjectionConfig: s.setProjectionConfig,
    openSpectatorWindow: s.openSpectatorWindow,
    closeSpectatorWindow: s.closeSpectatorWindow,
    fetchSpectatorWindowStatus: s.fetchSpectatorWindowStatus,
    setLiveProjectionConfig: s.setLiveProjectionConfig,
    clearError: s.clearError,
  }));

  const [sceneSelection, setSceneSelection] = useState<ProjectionScene>(
    projectionConfig.active_scene
  );

  useEffect(() => {
    fetchSpectatorWindowStatus();
  }, [fetchSpectatorWindowStatus]);

  useEffect(() => {
    setProjectionConfig(projectionConfig);
  }, [projectionConfig, setProjectionConfig]);

  const handleOpenWindow = async () => {
    await openSpectatorWindow({
      target_monitor_index: monitorIndex,
      fullscreen: false,
    });
  };

  const handleToggleFullscreen = async () => {
    if (isOpen) {
      await closeSpectatorWindow({});
      await openSpectatorWindow({
        target_monitor_index: monitorIndex,
        fullscreen: true,
      });
    } else {
      await openSpectatorWindow({
        target_monitor_index: monitorIndex,
        fullscreen: true,
      });
    }
  };

  const handleApplyProjection = async () => {
    await setLiveProjectionConfig({
      projection_config: {
        ...projectionConfig,
        active_scene: sceneSelection,
      },
    });
  };

  const sceneOptions: { value: ProjectionScene; label: string }[] = [
    { value: 'AUTO_FOLLOW_GM', label: 'Espelhamento Automático (Segue o Mestre)' },
    { value: 'LOCKED_COVER', label: 'Tela de Capa / Pausa' },
    { value: 'WORLD_MAP', label: 'Mapa Mundi' },
    { value: { kind: 'REGIONAL_MAP', map_id: '' } as ProjectionScene, label: 'Mapa Regional' },
    { value: 'ACTIVE_BATTLE', label: 'Batalha Atual' },
  ];

  if (error) {
    return (
      <Card className="mx-auto mt-10 max-w-2xl p-6">
        <div className="mb-4 flex items-center gap-2">
          <RpgIcon name="game-icons:alert" size={24} className="text-dm-accent-crimson" />
          <span className="text-sm font-semibold text-dm-accent-crimson">Erro</span>
        </div>
        <p className="text-sm text-dm-muted">{error}</p>
        <Button variant="ghost" onClick={clearError} className="mt-2">
          Dismiss
        </Button>
      </Card>
    );
  }

  return (
    <div className="dm-bg-obsidian dm-border-subtle flex h-full flex-col gap-4 rounded-lg border p-4">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Visão do Espectador / VTT</h2>
          <p className="text-sm text-dm-muted">
            Controle o que os jogadores veem em tempo real via janela secundária ou navegadores
            conectados.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={clearError} disabled={!error}>
          Limpar erro
        </Button>
      </div>

      {/* Status da janela */}
      <Panel className="bg-dm-elevated border border-dm-border p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`h-3 w-3 rounded-full ${isOpen ? 'animate-pulse bg-dm-accent-emerald' : 'bg-dm-accent-crimson'}`}
            />
            <span
              className={`text-sm font-semibold ${isOpen ? 'text-dm-accent-emerald' : 'text-dm-accent-crimson'}`}
            >
              {isOpen ? 'JANELA ABERTA' : 'JANELA FECHADA'}
            </span>
          </div>
          <div className="text-xs text-dm-muted">
            Monitores disponíveis: {availableMonitors.length}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
            <div className="mb-1 text-xs text-dm-muted">Monitor de destino</div>
            <Select
              value={monitorIndex != null ? String(monitorIndex) : '0'}
              onChange={() => {
                // Monitor selecionado é usado ao abrir a janela
              }}
              className="w-full text-xs"
            >
              {availableMonitors.map((m, i) => (
                <option key={i} value={String(i)}>
                  {m.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-center gap-2 rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
            <div className="text-xs text-dm-muted">Tela cheia:</div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleToggleFullscreen}
              disabled={isLoading}
            >
              {isOpen ? 'Alternar Tela Cheia' : 'Abrir em Tela Cheia'}
            </Button>
          </div>
          <div className="flex items-center justify-between rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
            <div className="text-xs text-dm-muted">Estado</div>
            <Badge variant={isOpen ? 'emerald' : 'slate'} className="text-[10px]">
              {isOpen ? 'Online' : 'Offline'}
            </Badge>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <Button
            variant={isOpen ? 'danger-crimson' : 'primary-gold'}
            size="sm"
            disabled={isLoading}
            onClick={isOpen ? () => closeSpectatorWindow({}) : handleOpenWindow}
          >
            {isOpen
              ? isLoading
                ? 'Fechando…'
                : 'Fechar Janela do Espectador'
              : isLoading
                ? 'Abrindo…'
                : 'Abrir Visão do Espectador'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!isOpen || isLoading}
            onClick={fetchSpectatorWindowStatus}
          >
            Atualizar Status
          </Button>
        </div>
      </Panel>

      {/* Diretor de Cena */}
      <Panel className="bg-dm-elevated border border-dm-border p-4">
        <h3 className="text-dm-primary mb-3 text-sm font-bold">
          Diretor de Cena — O que os jogadores veem
        </h3>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {sceneOptions.map((opt) => (
            <Button
              key={typeof opt.value === 'string' ? opt.value : opt.value.kind}
              variant={sceneSelection === opt.value ? 'primary-gold' : 'outline'}
              size="sm"
              onClick={() => setSceneSelection(opt.value)}
              className="w-full text-xs"
            >
              {opt.label}
            </Button>
          ))}
        </div>

        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
            <div className="mb-2 flex items-center gap-2">
              <input
                type="checkbox"
                checked={projectionConfig.sync_gm_camera}
                onChange={(e) =>
                  setProjectionConfig({
                    ...projectionConfig,
                    sync_gm_camera: e.target.checked,
                  })
                }
                className="rounded border-dm-border bg-dm-bg-interactive text-dm-accent-gold focus:ring-dm-accent-gold"
              />
              <label className="text-dm-primary cursor-pointer text-xs">
                Sincronizar Câmera do Mestre
              </label>
            </div>
            <p className="text-[10px] text-dm-muted">
              O zoom e pan da tela dos jogadores acompanham a câmera do narrador.
            </p>
          </div>
          <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
            <div className="mb-2 flex items-center gap-2">
              <input
                type="checkbox"
                checked={projectionConfig.show_initiative_bar}
                onChange={(e) =>
                  setProjectionConfig({
                    ...projectionConfig,
                    show_initiative_bar: e.target.checked,
                  })
                }
                className="rounded border-dm-border bg-dm-bg-interactive text-dm-accent-gold focus:ring-dm-accent-gold"
              />
              <label className="text-dm-primary cursor-pointer text-xs">
                Exibir Fila de Iniciativa
              </label>
            </div>
            <p className="text-[10px] text-dm-muted">Barra limpa de ordem de turnos no topo.</p>
          </div>
          <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
            <div className="mb-1 text-xs text-dm-muted">PV dos Inimigos</div>
            <Select
              value={projectionConfig.enemy_hp_visibility}
              onChange={(e) =>
                setProjectionConfig({
                  ...projectionConfig,
                  enemy_hp_visibility: e.target.value as
                    'HIDDEN' | 'HEALTH_STATUS_BAR_ONLY' | 'EXACT_NUMBERS',
                })
              }
              className="w-full text-xs"
            >
              <option value="HIDDEN">Oculto</option>
              <option value="HEALTH_STATUS_BAR_ONLY">Apenas Barra de Vida</option>
              <option value="EXACT_NUMBERS">Valores Exatos</option>
            </Select>
          </div>
        </div>

        <div className="mt-3 flex justify-end">
          <Button variant="primary-gold" size="sm" onClick={handleApplyProjection}>
            Aplicar Configuração de Cena
          </Button>
        </div>
      </Panel>

      {/* Monitor de retorno (preview) */}
      <Panel className="bg-dm-elevated flex-1 border border-dm-border p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-dm-primary text-sm font-bold">
            Monitor de Retorno (Pré-visualização)
          </h3>
          <span className="text-xs text-dm-muted">O que os jogadores estão vendo agora</span>
        </div>
        <div className="flex h-64 w-full items-center justify-center rounded border border-dm-border-subtle bg-[#0a0a0a]">
          <EmptyState
            icon="game-icons:monitor"
            title="Pré-visualização da Espectadora"
            description={
              isOpen
                ? 'Janela do espectador ativa — sincronizando com o narrador.'
                : 'Abra a janela do espectador para visualizar a cena projetada.'
            }
            className="max-w-md"
          />
        </div>
      </Panel>
    </div>
  );
}

export default SpectatorControlPage;

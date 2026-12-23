/* ============================================================================
   DungeonMaster — SpectatorViewportApp (Passo 34/50 + 36/50)
   Tela isolada para navegadores de jogadores (Modo Espectador / VTT).
   Não carrega Sidebar, Titlebar de edição, Scratchpad nem botões do Mestre.
   Consome exclusivamente payloads sanitizados do LivePayloadSanitizer.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { EmptyState } from '@shared/components/ui/EmptyState';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import { Panel } from '@shared/components/ui/Panel';
import { Badge } from '@shared/components/ui/Badge';
import { listen } from '@tauri-apps/api/event';
import type { DownstreamMessage } from '@shared/types/liveProtocol';
import { LiveMediaOverlayStage } from '../../send-images/components/LiveMediaOverlayStage';
import type { ActiveImageOverlay } from '../../send-images/types';
import { LiveBroadcastBannerStage } from '../../send-message/components/LiveBroadcastBannerStage';
import type { ActiveScreenAnnouncement, LiveBannerStyle } from '../../send-message/types';

export function SpectatorViewportApp() {
  const [activeScene, setActiveScene] = useState<string>('LOCKED_COVER');
  const [syncGmCamera, setSyncGmCamera] = useState(false);
  const [showInitiativeBar, setShowInitiativeBar] = useState(true);
  const [enemyHpVisibility, setEnemyHpVisibility] = useState<
    'HIDDEN' | 'HEALTH_STATUS_BAR_ONLY' | 'EXACT_NUMBERS'
  >('HEALTH_STATUS_BAR_ONLY');
  const [sanitizedData, setSanitizedData] = useState<Record<string, unknown> | null>(null);
  const [activeOverlay, setActiveOverlay] = useState<ActiveImageOverlay | null>(null);
  const [activeAnnouncement, setActiveAnnouncement] = useState<ActiveScreenAnnouncement | null>(
    null
  );

  useEffect(() => {
    const unlisten = listen<DownstreamMessage>('live:projection_changed', (event) => {
      const payload = event.payload as unknown as Record<string, unknown>;
      setActiveScene(String(payload.active_scene ?? 'LOCKED_COVER'));
      setSyncGmCamera(Boolean(payload.sync_gm_camera));
      setShowInitiativeBar(Boolean(payload.show_initiative_bar));
      setEnemyHpVisibility(
        (payload.enemy_hp_visibility as 'HIDDEN' | 'HEALTH_STATUS_BAR_ONLY' | 'EXACT_NUMBERS') ??
          'HEALTH_STATUS_BAR_ONLY'
      );
      const sd = payload.sanitized_data;
      setSanitizedData(sd && typeof sd === 'object' ? (sd as Record<string, unknown>) : null);
    });

    const unlistenOverlayPush = listen<ActiveImageOverlay>('live:media_overlay_push', (event) => {
      const payload = event.payload as unknown as Record<string, unknown>;
      const overlay: ActiveImageOverlay = {
        overlay_id: String(payload.overlay_id ?? ''),
        media_path: String(payload.media_path ?? ''),
        config: {
          title_caption: payload.title_caption == null ? undefined : String(payload.title_caption),
          transition_type: String(payload.transition_type ?? 'FADE') as
            'NONE' | 'FADE' | 'DRAMATIC_ZOOM' | 'SLIDE_UP' | 'PARCHMENT_UNROLL',
          transition_duration_ms:
            payload.transition_duration_ms == null ? 600 : Number(payload.transition_duration_ms),
          display_mode: String(payload.display_mode ?? 'MANUAL') as 'TIMED' | 'MANUAL',
          duration_seconds:
            payload.duration_seconds == null ? undefined : Number(payload.duration_seconds),
          backdrop_opacity:
            payload.backdrop_opacity == null ? 0.6 : Number(payload.backdrop_opacity),
        },
        sent_at: new Date().toISOString(),
      };
      setActiveOverlay(overlay);
    });

    const unlistenOverlayClear = listen<{ overlay_id: string }>('live:media_overlay_clear', () => {
      setActiveOverlay(null);
    });

    const unlistenAnnouncement = listen<ActiveScreenAnnouncement>(
      'live:screen_announcement',
      (event) => {
        const payload = event.payload as unknown as Record<string, unknown>;
        const announcement: ActiveScreenAnnouncement = {
          announcement_id: String(payload.announcement_id ?? ''),
          message_text: String(payload.message_text ?? ''),
          banner_style: (payload.banner_style as LiveBannerStyle) ?? 'ARCANE_SCROLL',
          color: String(payload.color_hex ?? '#d4af37'),
          sent_at: new Date().toISOString(),
        };
        setActiveAnnouncement(announcement);
      }
    );

    const unlistenAnnouncementClear = listen<{ announcement_id: string }>(
      'live:screen_announcement_clear',
      () => {
        setActiveAnnouncement(null);
      }
    );

    return () => {
      unlisten.then((unsub) => unsub());
      unlistenOverlayPush.then((unsub) => unsub());
      unlistenOverlayClear.then((unsub) => unsub());
      unlistenAnnouncement.then((unsub) => unsub());
      unlistenAnnouncementClear.then((unsub) => unsub());
    };
  }, []);

  const sceneLabelMap: Record<string, string> = {
    AUTO_FOLLOW_GM: 'Espelhamento Automático (Segue o Mestre)',
    LOCKED_COVER: 'Tela de Capa / Pausa',
    WORLD_MAP: 'Mapa Mundi',
    REGIONAL_MAP: 'Mapa Regional',
    ACTIVE_BATTLE: 'Batalha Atual',
  };

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col">
      <header className="dm-border-subtle bg-dm-obsidian flex items-center justify-between border-b p-4">
        <div className="flex items-center gap-3">
          <RpgIcon name="game-icons:mask" size={24} className="text-dm-accent-gold" />
          <div>
            <h1 className="text-dm-primary text-lg font-bold">
              DungeonMaster — Visão do Espectador
            </h1>
            <p className="text-xs text-dm-muted">
              Cena atual:{' '}
              <span className="font-mono text-dm-accent-gold">
                {sceneLabelMap[activeScene] ?? activeScene}
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {syncGmCamera && (
            <Badge variant="emerald" className="text-[10px]">
              Câmera Sincronizada
            </Badge>
          )}
          {showInitiativeBar && (
            <Badge variant="emerald" className="text-[10px]">
              Iniciativa Visível
            </Badge>
          )}
          <Badge
            variant={
              enemyHpVisibility === 'HIDDEN'
                ? 'slate'
                : enemyHpVisibility === 'HEALTH_STATUS_BAR_ONLY'
                  ? 'emerald'
                  : 'crimson'
            }
            className="text-[10px]"
          >
            PV: {enemyHpVisibility}
          </Badge>
        </div>
      </header>

      <main className="relative flex-1 overflow-hidden">
        {activeScene === 'LOCKED_COVER' && (
          <div className="flex h-full w-full flex-col items-center justify-center bg-dm-bg-interactive p-8">
            <RpgIcon name="game-icons:scroll" size={96} className="mb-6 text-dm-muted/30" />
            <h2 className="text-dm-primary mb-2 text-2xl font-bold">Aguardando o Narrador…</h2>
            <p className="max-w-md text-center text-dm-muted">
              A sessão ao vivo está em modo de capa. O narrador ainda não selecionou uma cena para
              compartilhar com os jogadores.
            </p>
          </div>
        )}

        {activeScene === 'WORLD_MAP' && (
          <Panel className="bg-dm-obsidian h-full w-full border-dm-border p-4">
            <div className="flex h-full w-full items-center justify-center rounded border border-dm-border-subtle bg-dm-bg-interactive">
              <EmptyState
                icon="game-icons:world-map"
                title="Mapa Mundi"
                description="O mapa mundi está sendo compartilhado pelo narrador."
                className="max-w-md"
              />
            </div>
          </Panel>
        )}

        {activeScene === 'REGIONAL_MAP' && (
          <Panel className="bg-dm-obsidian h-full w-full border-dm-border p-4">
            <div className="flex h-full w-full items-center justify-center rounded border border-dm-border-subtle bg-dm-bg-interactive">
              <EmptyState
                icon="game-icons:map"
                title="Mapa Regional"
                description="O mapa regional está sendo compartilhado pelo narrador."
                className="max-w-md"
              />
            </div>
          </Panel>
        )}

        {activeScene === 'ACTIVE_BATTLE' && (
          <div className="h-full w-full bg-[#0a0a0a]">
            <div
              className="absolute inset-0 z-10 bg-[#000]/100"
              style={{ pointerEvents: 'none' }}
            />
            <div className="absolute inset-0 z-20">
              <div className="absolute left-2 top-2 rounded bg-[#000]/80 px-2 py-1 text-xs text-dm-muted">
                Modo Espectador — Névoa de Guerra Ativa
              </div>
              {sanitizedData && (
                <div className="absolute bottom-2 left-2 rounded bg-[#000]/80 px-2 py-1 text-xs text-dm-muted">
                  Rodada:{' '}
                  {String((sanitizedData as Record<string, unknown> | null)?.current_round ?? '-')}
                </div>
              )}
            </div>
          </div>
        )}

        {activeScene === 'PLAYER_SHEET_SYNC' && (
          <Panel className="bg-dm-obsidian h-full w-full border-dm-border p-4">
            <div className="flex h-full w-full items-center justify-center rounded border border-dm-border-subtle bg-dm-bg-interactive">
              <EmptyState
                icon="game-icons:character-sheet"
                title="Ficha do Personagem"
                description="Dados da ficha estão sendo sincronizados pelo narrador."
                className="max-w-md"
              />
            </div>
          </Panel>
        )}
      </main>

      <footer className="dm-border-subtle bg-dm-obsidian/50 border-t p-2 text-xs text-dm-muted">
        <div className="flex items-center justify-between">
          <span>Modo Espectador — Conexão Segura</span>
          <span>ID da Sessão: {sanitizedData ? 'ativa' : 'espera'}</span>
        </div>
      </footer>

      {activeOverlay && (
        <LiveMediaOverlayStage overlay={activeOverlay} onRemove={() => setActiveOverlay(null)} />
      )}

      {activeAnnouncement && (
        <LiveBroadcastBannerStage
          announcement={activeAnnouncement}
          onRemove={() => setActiveAnnouncement(null)}
        />
      )}
    </div>
  );
}

export default SpectatorViewportApp;

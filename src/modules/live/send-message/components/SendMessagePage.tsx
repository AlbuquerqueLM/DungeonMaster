/* ============================================================================
   DungeonMaster — SendMessagePage (Passo 37/50)
   Workspace dividido para o narrador: coluna esquerda com central de sussurros
   privados (1-para-1) e coluna direita com projetor de broadcast na tela.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import { useSendMessageStore } from '../store';
import { sendPrivateWhisperToClient } from '../ipc';
import { Button, Select, Panel, Card, EmptyState } from '@shared/components/ui';
import { Badge } from '@shared/components/ui/Badge';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type {
  ConnectedClientDto,
  LiveBannerStyle,
  BroadcastLiveScreenAnnouncementCommand,
} from '../types';
import { BANNER_STYLES, ANNOUNCEMENT_DURATION_PRESETS } from '../types';

export function SendMessagePage() {
  const { activeCampaignId } = useCampaignStore();
  const {
    connectedClients,
    selectedClientId,
    privateChatHistory,
    unreadCounts,
    isLoadingClients,
    error,
    setError,
    clearError,
    fetchConnectedClients,
    selectClient,
    markClientRead,
    getUnreadCount,
    fetchPrivateChatHistory,
    broadcastLiveScreenAnnouncement,
    clearLiveScreenAnnouncement,
  } = useSendMessageStore((s) => ({
    connectedClients: s.connectedClients,
    selectedClientId: s.selectedClientId,
    privateChatHistory: s.privateChatHistory,
    unreadCounts: s.unreadCounts,
    isLoadingClients: s.isLoadingClients,
    error: s.error,
    setError: s.setError,
    clearError: s.clearError,
    fetchConnectedClients: s.fetchConnectedClients,
    selectClient: s.selectClient,
    markClientRead: s.markClientRead,
    getUnreadCount: s.getUnreadCount,
    fetchPrivateChatHistory: s.fetchPrivateChatHistory,
    broadcastLiveScreenAnnouncement: s.broadcastLiveScreenAnnouncement,
    clearLiveScreenAnnouncement: s.clearLiveScreenAnnouncement,
  }));

  const [newMessage, setNewMessage] = useState('');
  const [announcementText, setAnnouncementText] = useState('');
  const [bannerStyle, setBannerStyle] = useState<LiveBannerStyle>('ARCANE_SCROLL');
  const [durationSeconds, setDurationSeconds] = useState<number>(10);
  const [isManualDuration, setIsManualDuration] = useState(false);

  useEffect(() => {
    if (activeCampaignId) {
      fetchConnectedClients();
    }
  }, [activeCampaignId, fetchConnectedClients]);

  const selectedClient = connectedClients.find((c) => c.client_id === selectedClientId);
  const unread = selectedClientId ? getUnreadCount(selectedClientId) : 0;

  const handleSelectClient = (client: ConnectedClientDto) => {
    selectClient(client);
    setNewMessage('');
    void fetchPrivateChatHistory(client.client_id);
    markClientRead(client.client_id);
  };

  const handleSendWhisper = async () => {
    if (!selectedClientId || !newMessage.trim()) return;
    setError(null);
    await sendPrivateWhisperToClient({
      target_client_id: selectedClientId,
      message_text: newMessage.trim(),
      sender_alias: undefined,
    });
    setNewMessage('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendWhisper();
    }
  };

  const handleBroadcastAnnouncement = async () => {
    if (!announcementText.trim()) return;
    setError(null);
    const broadcastInput: BroadcastLiveScreenAnnouncementCommand = {
      message_text: announcementText.trim(),
      banner_style: bannerStyle,
    };
    if (!isManualDuration) {
      broadcastInput.duration_seconds = durationSeconds;
    }
    await broadcastLiveScreenAnnouncement(broadcastInput);
    setAnnouncementText('');
  };

  const handleClearAnnouncement = async () => {
    await clearLiveScreenAnnouncement(undefined);
  };

  const handleBannerStyleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setBannerStyle(e.target.value as LiveBannerStyle);
  };

  const handleDurationPreset = (seconds: number) => {
    if (seconds === -1) {
      setIsManualDuration(true);
      setDurationSeconds(10);
    } else {
      setIsManualDuration(false);
      setDurationSeconds(seconds);
    }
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
          Selecione uma campanha para usar o envio de mensagens ao vivo.
        </p>
      </Card>
    );
  }

  return (
    <div className="dm-bg-obsidian dm-border-subtle flex h-full flex-col gap-4 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Enviar Mensagem ao Vivo</h2>
          <p className="text-sm text-dm-muted">
            Chat privado (sussurros 1-para-1) e anúncios de broadcast para todos os jogadores.
          </p>
        </div>
        <Button variant="ghost" onClick={clearError} disabled={!error}>
          Limpar erro
        </Button>
      </div>

      <div className="flex flex-1 flex-col gap-4 lg:flex-row">
        {/* Coluna Esquerda — Central de Sussurros Privados */}
        <div className="flex flex-1 flex-col gap-4">
          <Panel className="bg-dm-elevated flex flex-1 flex-col border border-dm-border p-4">
            <div className="mb-3 flex items-center gap-2">
              <RpgIcon name="game-icons:whisper" size={20} className="text-dm-accent-gold" />
              <span className="text-dm-primary text-sm font-semibold">
                Sussurros Privados (1-para-1)
              </span>
            </div>

            <div className="mb-4 flex-1 overflow-y-auto">
              {isLoadingClients ? (
                <div className="flex h-full items-center justify-center">
                  <p className="text-xs text-dm-muted">Carregando clientes…</p>
                </div>
              ) : connectedClients.length === 0 ? (
                <EmptyState
                  icon="game-icons:users"
                  title="Nenhum cliente conectado"
                  description="Os jogadores precisam se conectar na Live para receber sussurros."
                  className="max-w-md"
                />
              ) : (
                <div className="space-y-1">
                  {connectedClients.map((client) => {
                    const unreadCount = unreadCounts[client.client_id] ?? 0;
                    const isSelected = client.client_id === selectedClientId;
                    return (
                      <button
                        key={client.client_id}
                        onClick={() => handleSelectClient(client)}
                        className={[
                          'flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors',
                          isSelected
                            ? 'bg-dm-accent-gold/10 border-dm-accent-gold'
                            : 'border-dm-border-subtle hover:bg-dm-bg-interactive',
                        ]
                          .filter(Boolean)
                          .join('')}
                      >
                        <div className="flex flex-1 items-center gap-2">
                          <div
                            className={`h-2.5 w-2.5 rounded-full ${
                              client.is_authenticated
                                ? 'bg-dm-accent-emerald'
                                : 'bg-dm-accent-crimson'
                            }`}
                          />
                          <span className="text-dm-primary truncate text-xs">
                            {client.display_name}
                          </span>
                          {unreadCount > 0 && (
                            <Badge variant="crimson" className="text-[10px]">
                              {unreadCount}
                            </Badge>
                          )}
                        </div>
                        <RpgIcon name="game-icons:chat" size={14} className="text-dm-muted" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {selectedClient && (
              <div className="flex flex-1 flex-col gap-3 border-t border-dm-border-subtle pt-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-semibold text-dm-muted">
                    Conversando com {selectedClient.display_name}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] ${
                      unread > 0
                        ? 'bg-dm-accent-crimson/20 border-dm-accent-crimson/30 border text-dm-accent-crimson'
                        : 'bg-dm-bg-intermediate border border-dm-border-subtle text-dm-muted'
                    }`}
                  >
                    {unread > 0 ? `${unread} não lida(s)` : 'Histórico carregado'}
                  </span>
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto pb-2">
                  {privateChatHistory.length === 0 && (
                    <p className="py-4 text-center text-[10px] text-dm-muted/60">
                      Sem mensagens trocadas ainda.
                    </p>
                  )}
                  {privateChatHistory.map((msg) => (
                    <div
                      key={msg.id}
                      className={[
                        'flex max-w-[80%] gap-2',
                        msg.is_from_narrator ? 'flex-row-reverse' : 'flex-row',
                      ]
                        .filter(Boolean)
                        .join('')}
                    >
                      <div
                        className={[
                          'max-w-[70%] break-words rounded-lg rounded-tl-xl px-3 py-2 text-xs',
                          msg.is_from_narrator
                            ? 'bg-dm-accent-gold/20 text-dm-primary border-dm-accent-gold/30 rounded-bl-xl rounded-br-xl rounded-tr-xl border'
                            : 'bg-dm-bg-intermediate rounded-bl-xl rounded-tl-xl rounded-tr-xl border border-dm-border-subtle text-dm-muted',
                        ]
                          .filter(Boolean)
                          .join('')}
                      >
                        <p className="leading-snug">{msg.message}</p>
                        <span className="mt-1 block text-[9px] text-dm-muted/60">
                          {msg.sender} •{' '}
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Escreva seu sussurro… (Enter para enviar)"
                    className="dm-bg-interactive dm-text-primary focus:dm-border-gold focus:ring-gold/20 flex-1 resize-none rounded-lg border border-dm-border-subtle px-3 py-2 text-xs focus:outline-none"
                    rows={2}
                  />
                  <Button
                    variant="primary-gold"
                    size="sm"
                    onClick={handleSendWhisper}
                    disabled={!newMessage.trim() || isLoadingClients}
                    leftIcon="➤"
                  >
                    Enviar
                  </Button>
                </div>
                <p className="text-[9px] text-dm-muted">
                  O sussurro é entregue exclusivamente a {selectedClient.display_name}. Nenhum outro
                  jogador recebe esta mensagem.
                </p>
              </div>
            )}
          </Panel>
        </div>

        {/* Coluna Direita — Projetor de Broadcast */}
        <div className="flex flex-1 flex-col gap-4 lg:w-[420px]">
          <Panel className="bg-dm-elevated flex flex-1 flex-col border border-dm-border p-4">
            <div className="mb-3 flex items-center gap-2">
              <RpgIcon name="game-icons:theater-masks" size={20} className="text-dm-accent-gold" />
              <span className="text-dm-primary text-sm font-semibold">
                Projetor de Broadcast na Tela
              </span>
            </div>

            <div className="flex-1 space-y-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs text-dm-muted">Texto do anúncio</label>
                <textarea
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  placeholder="Ex: O selo real de Cormyr foi quebrado!"
                  className="dm-bg-interactive dm-text-primary focus:dm-border-gold focus:ring-gold/20 resize-none rounded-lg border border-dm-border-subtle px-3 py-2 text-xs focus:outline-none"
                  rows={3}
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs text-dm-muted">Estilo do letreiro</label>
                <Select
                  value={bannerStyle}
                  onChange={handleBannerStyleChange}
                  className="w-full text-xs"
                >
                  {BANNER_STYLES.map((style) => (
                    <option key={style.value} value={style.value}>
                      {style.label}
                    </option>
                  ))}
                </Select>
                <div className="flex gap-2">
                  {BANNER_STYLES.map((style) => (
                    <button
                      key={style.value}
                      onClick={() => setBannerStyle(style.value)}
                      className={`h-8 w-8 rounded-lg border transition-colors ${
                        bannerStyle === style.value
                          ? 'border-dm-accent-gold ring-2 ring-dm-accent-gold'
                          : 'border-dm-border-subtle hover:border-dm-border'
                      }`}
                      style={{ backgroundColor: style.color }}
                      title={style.label}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs text-dm-muted">Tempo de exibição</label>
                <div className="flex gap-2">
                  {ANNOUNCEMENT_DURATION_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      onClick={() => handleDurationPreset(preset.seconds)}
                      className={`flex-1 rounded border px-2 py-1.5 text-[10px] transition-colors ${
                        !isManualDuration && durationSeconds === preset.seconds
                          ? 'bg-dm-accent-gold/10 border-dm-accent-gold text-dm-accent-gold'
                          : isManualDuration && preset.seconds === -1
                            ? 'bg-dm-accent-gold/10 border-dm-accent-gold text-dm-accent-gold'
                            : 'border-dm-border-subtle text-dm-muted hover:border-dm-border'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearAnnouncement}
                  disabled={isLoadingClients}
                >
                  Remover Anúncio da Tela
                </Button>
                <Button
                  variant="danger-crimson"
                  size="md"
                  onClick={handleBroadcastAnnouncement}
                  disabled={!announcementText.trim()}
                >
                  Projetar Mensagem para Todos
                </Button>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export default SendMessagePage;

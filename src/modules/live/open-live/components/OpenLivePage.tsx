/* ============================================================================
   DungeonMaster — OpenLivePage (Passo 32/50)
   Painel de controle de transmissão remota (Modo Live / VTT).
   ============================================================================ */

import { useEffect, useState } from 'react';
import { useLiveStore } from '../store';
import { Button, Input, Badge, Panel, Card } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { LiveSessionStatus } from '../types';
import { LIVE_SESSION_STATUSES } from '../types';

const DEFAULT_PORT = 8765;

interface OpenLivePageProps {
  campaignId: string;
}

export function OpenLivePage({ campaignId }: OpenLivePageProps) {
  const {
    status,
    isLoading,
    error,
    setStatus,
    setError,
    clearError,
    startLiveSession,
    stopLiveSession,
    fetchLiveStatus,
    kickLiveClient,
  } = useLiveStore((s) => ({
    status: s.status,
    isLoading: s.isLoading,
    error: s.error,
    setStatus: s.setStatus,
    setError: s.setError,
    clearError: s.clearError,
    startLiveSession: s.startLiveSession,
    stopLiveSession: s.stopLiveSession,
    fetchLiveStatus: s.fetchLiveStatus,
    kickLiveClient: s.kickLiveClient,
  }));

  const [port, setPort] = useState(DEFAULT_PORT);
  const [enablePublicTunnel, setEnablePublicTunnel] = useState(false);
  const [copyTooltip, setCopyTooltip] = useState<string | null>(null);
  const [pollingInterval, setPollingInterval] = useState<ReturnType<typeof setInterval> | null>(
    null
  );

  const isLive = status?.status === 'LIVE';
  const statusInfo = status?.status
    ? LIVE_SESSION_STATUSES[status.status as LiveSessionStatus]
    : LIVE_SESSION_STATUSES.OFFLINE;

  useEffect(() => {
    if (isLive && status) {
      if (!pollingInterval) {
        const interval = setInterval(() => {
          fetchLiveStatus();
        }, 3000);
        setPollingInterval(interval);
      }
    } else {
      if (pollingInterval) {
        clearInterval(pollingInterval);
        setPollingInterval(null);
      }
    }
  }, [isLive, status, pollingInterval, fetchLiveStatus]);

  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [pollingInterval]);

  const handleStart = async () => {
    setError(null);
    try {
      await startLiveSession({
        campaign_id: campaignId,
        port,
        enable_public_tunnel: enablePublicTunnel,
      });
      setTimeout(() => {
        fetchLiveStatus();
      }, 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao iniciar Live');
    }
  };

  const handleStop = async () => {
    setError(null);
    try {
      await stopLiveSession({});
      setStatus(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao encerrar Live');
    }
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopyTooltip(`${label} copiado!`);
      setTimeout(() => setCopyTooltip(null), 2000);
    });
  };

  const handleKick = (clientId: string) => {
    kickLiveClient({ client_id: clientId });
  };

  const getIpDisplay = (ip: string) => {
    const parts = ip.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.${parts[2]}.xxx`;
    }
    return ip;
  };

  const formatTime = (timestamp: string) => {
    try {
      return new Date(timestamp).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return timestamp;
    }
  };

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

  const badgeVariant = statusInfo.color === '#10B981' ? 'emerald' : 'crimson';
  const dotClass = isLive ? 'bg-dm-accent-emerald animate-pulse' : 'bg-dm-accent-crimson';
  const dotLabel = isLive ? 'text-dm-accent-emerald' : 'text-dm-accent-crimson';
  const dotText = isLive ? 'TRANSMISSÃO AO VIVO' : 'TRANSMISSÃO OFFLINE';

  return (
    <div className="dm-bg-obsidian dm-border-subtle flex h-full flex-col gap-4 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Abrir Live / VTT Remoto</h2>
          <p className="text-sm text-dm-muted">
            Transmita a batalha ativa para navegadores de jogadores via HTTP/WebSocket.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={clearError} disabled={!error}>
          Limpar erro
        </Button>
      </div>

      <Panel className="bg-dm-elevated border border-dm-border p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`h-3 w-3 rounded-full ${dotClass}`} />
            <span className={`text-sm font-semibold ${dotLabel}`}>{dotText}</span>
          </div>
          <Badge variant={badgeVariant} className="text-xs">
            {statusInfo.label}
          </Badge>
        </div>

        <div>
          {status ? (
            <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
                <div className="mb-1 text-xs text-dm-muted">Porta TCP</div>
                <div className="text-dm-primary font-mono text-lg">
                  {status.status === 'LIVE' ? String(port) : '—'}
                </div>
              </div>
              <div className="rounded border border-dm-border-subtle bg-dm-bg-interactive p-3">
                <div className="mb-1 text-xs text-dm-muted">Código da Sessão</div>
                <div className="text-dm-primary font-mono text-lg">
                  {status.session_code || '—'}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-4 text-center">
              <p className="text-dm-muted">Nenhuma sessão Live ativa.</p>
              <Button variant="primary-gold" size="sm" disabled={isLoading} onClick={handleStart}>
                {isLoading ? 'Iniciando…' : 'Abrir Live / Iniciar Servidor'}
              </Button>
            </div>
          )}
        </div>

        {status && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs text-dm-muted">Porta:</label>
              <Input
                type="number"
                value={port}
                onChange={(e) => setPort(parseInt(e.target.value) || DEFAULT_PORT)}
                className="w-20 text-xs"
                disabled={isLive}
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-dm-muted">Link público:</label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEnablePublicTunnel((v) => !v)}
                className="px-2"
              >
                {enablePublicTunnel ? 'Ativado' : 'Desativado'}
              </Button>
            </div>
            {isLive ? (
              <Button variant="danger-crimson" size="sm" disabled={isLoading} onClick={handleStop}>
                {isLoading ? 'Encerrando…' : 'Encerrar Transmissão'}
              </Button>
            ) : (
              <Button variant="primary-gold" size="sm" disabled={isLoading} onClick={handleStart}>
                {isLoading ? 'Iniciando…' : 'Abrir Live / Iniciar Servidor'}
              </Button>
            )}
          </div>
        )}
      </Panel>

      {isLive && status && (
        <Panel className="bg-dm-elevated border border-dm-border p-5">
          <h3 className="text-dm-primary mb-3 text-sm font-semibold">
            Compartilhamento &amp; Convite
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card className="border border-dm-border-subtle p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-dm-primary text-xs font-medium">Rede Local (LAN)</span>
                <span className="text-xs text-dm-muted">Wi-Fi / Mesa presencial</span>
              </div>
              <div className="link-box" onClick={() => handleCopy(status.lan_url!, 'Link LAN')}>
                {status.lan_url}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopy(status.lan_url!, 'Link LAN')}
                >
                  Copiar link
                </Button>
                {copyTooltip === 'Link LAN copiado!' && (
                  <Badge variant="emerald" className="text-[10px]">
                    ✓ Copiado
                  </Badge>
                )}
              </div>
            </Card>

            <Card className="border border-dm-border-subtle p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-dm-primary text-xs font-medium">Internet (Remoto)</span>
                <span className="text-xs text-dm-muted">Jogadores fora da LAN</span>
              </div>
              <div
                className="link-box"
                onClick={() => handleCopy(status.public_url || '', 'Link público')}
              >
                {status.public_url || 'Túnel não configurado'}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!status.public_url}
                  onClick={() => handleCopy(status.public_url!, 'Link público')}
                >
                  Copiar link
                </Button>
                {copyTooltip === 'Link público copiado!' && (
                  <Badge variant="emerald" className="text-[10px]">
                    ✓ Copiado
                  </Badge>
                )}
              </div>
            </Card>
          </div>

          <div className="mt-4">
            <div className="flex items-center gap-3">
              <span className="text-dm-primary text-xs font-medium">Código da Sessão</span>
              <div className="text-dm-primary font-mono text-lg font-bold">
                {status.session_code}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(status.session_code!, 'Código da sessão')}
              >
                Copiar
              </Button>
            </div>
            <div className="mt-3">
              {status.lan_url && (
                <div className="qr-code">
                  <svg
                    width={200}
                    height={200}
                    viewBox="0 0 200 200"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <rect width="100%" height="100%" fill="#fff" />
                    <rect x="0" y="0" width="28" height="28" fill="#000" />
                    <rect x="172" y="0" width="28" height="28" fill="#000" />
                    <rect x="0" y="172" width="28" height="28" fill="#000" />
                    <rect x="80" y="80" width="40" height="40" fill="#000" />
                    <rect x="95" y="95" width="10" height="10" fill="#fff" />
                  </svg>
                  <p className="mt-2 text-xs text-dm-muted">
                    Escaneie para acessar o link da sessão
                  </p>
                </div>
              )}
            </div>
          </div>
        </Panel>
      )}

      {isLive && status && status.clients.length > 0 && (
        <Panel className="bg-dm-elevated border border-dm-border p-5">
          <h3 className="text-dm-primary mb-3 text-sm font-semibold">
            Jogadores Conectados ({status.clients.length})
          </h3>
          <div className="max-h-48 overflow-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-dm-border-subtle">
                  <th className="pb-2 text-left text-dm-muted">Jogador</th>
                  <th className="pb-2 text-left text-dm-muted">IP</th>
                  <th className="pb-2 text-left text-dm-muted">Conectado</th>
                  <th className="pb-2 text-right text-dm-muted">Ação</th>
                </tr>
              </thead>
              <tbody>
                {status.clients.map((client) => (
                  <tr
                    key={client.id}
                    className="hover:bg-dm-bg-interactive/50 border-b border-dm-border-subtle"
                  >
                    <td className="py-2">
                      <div className="flex items-center gap-2">
                        <RpgIcon name="game-icons:user" size={14} className="text-dm-muted" />
                        <span className="text-dm-primary">{client.display_name}</span>
                      </div>
                    </td>
                    <td className="py-2 text-dm-muted">{getIpDisplay(client.ip_address)}</td>
                    <td className="py-2 text-dm-muted">{formatTime(client.connected_at)}</td>
                    <td className="py-2 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleKick(client.id)}
                        className="hover:text-dm-accent-crimson/80 text-xs text-dm-accent-crimson"
                      >
                        Expulsar
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {isLoading && (
        <div className="py-4 text-center">
          <p className="text-xs text-dm-muted">Processando…</p>
        </div>
      )}
    </div>
  );
}

export default OpenLivePage;

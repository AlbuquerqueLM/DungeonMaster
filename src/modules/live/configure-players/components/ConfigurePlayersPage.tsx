/* ============================================================================
   DungeonMaster — ConfigurePlayersPage (Passo 38/50)
   Painel de gestão de acessos e limites da Live para o narrador.
   Permite atribuir papéis (Espectador / Dono de Personagem), vincular fichas,
   definir limites de movimento e gerenciar o orçamento de deslocamento por turno.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { useConfigurePlayersStore } from '../store';
import { Button, Select, Input, Panel, Card, EmptyState } from '@shared/components/ui';
import { Badge } from '@shared/components/ui/Badge';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { ConnectedClientWithRole } from '../types';
import { LIVE_CLIENT_ROLES, MOVEMENT_PRESETS } from '../types';

interface ClientCardProps {
  client: ConnectedClientWithRole;
  onAssignRole: (
    clientId: string,
    role: string,
    sheetId?: string,
    movementOverride?: number
  ) => void;
  onResetMovement: (battleId: string, combatantId: string) => void;
  isSaving: boolean;
}

function ClientCard({ client, onAssignRole, onResetMovement, isSaving }: ClientCardProps) {
  const [role, setRole] = useState(client.role);
  const [sheetId, setSheetId] = useState(client.assigned_sheet_id ?? '');
  const [movementOverride, setMovementOverride] = useState(
    client.max_movement_override?.toString() ?? ''
  );
  const [isAssigning, setIsAssigning] = useState(false);

  const handleAssign = async () => {
    setIsAssigning(true);
    await onAssignRole(
      client.client_id,
      role,
      sheetId || undefined,
      movementOverride ? parseFloat(movementOverride) : undefined
    );
    setIsAssigning(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between rounded-xl border border-[#2d2d3a] bg-[#17171e] p-4">
        <div className="flex items-center gap-3">
          <div
            className={`h-3 w-3 rounded-full ${
              client.is_authenticated
                ? 'animate-pulse bg-dm-accent-emerald'
                : 'bg-dm-accent-crimson'
            }`}
          />
          <div>
            <span className="text-dm-primary text-sm font-bold">{client.display_name}</span>
            <span className="text-[10px] text-dm-muted">{client.client_id.slice(0, 8)}…</span>
          </div>
          <Badge
            variant={client.role === 'PLAYER_OWNER' ? 'emerald' : 'slate'}
            className="text-[10px]"
          >
            {client.role === 'PLAYER_OWNER' ? 'Dono de Personagem' : 'Espectador'}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {client.max_movement_override !== null && client.max_movement_override !== undefined && (
            <span className="rounded border border-[#33415a] bg-[#0a0a0a] px-2 py-0.5 text-[10px] text-dm-muted">
              Mov: {client.max_movement_override}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onResetMovement('battle-active', client.client_id)}
            disabled={isAssigning}
            leftIcon="🔄"
          >
            Resetar Movimento
          </Button>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Papel</label>
            <Select
              value={role}
              onChange={(e) => setRole(e.target.value as 'SPECTATOR' | 'PLAYER_OWNER')}
              className="w-full text-xs"
            >
              {LIVE_CLIENT_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">
              Ficha da Party
            </label>
            <Input
              type="text"
              placeholder="ID da ficha…"
              value={sheetId}
              onChange={(e) => setSheetId(e.target.value)}
              className="w-full text-xs"
              disabled={role !== 'PLAYER_OWNER'}
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">
              Limite Mov. Custom.
            </label>
            <Input
              type="number"
              placeholder="Ex: 9.0"
              value={movementOverride}
              onChange={(e) => setMovementOverride(e.target.value)}
              className="w-full text-xs"
              disabled={role !== 'PLAYER_OWNER'}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            variant="primary-gold"
            size="sm"
            onClick={handleAssign}
            disabled={isAssigning || isSaving}
            leftIcon="💾"
          >
            {isAssigning ? 'Aplicando…' : 'Aplicar'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ConfigurePlayersPage() {
  const {
    clients,
    globalSettings,
    error,
    savingClientId,
    setError,
    clearError,
    assignClientRole,
    resetCombatantMovement,
    togglePlayerMovement,
    setDefaultMovement,
  } = useConfigurePlayersStore((s) => ({
    clients: s.clients,
    globalSettings: s.globalSettings,
    error: s.error,
    savingClientId: s.savingClientId,
    setError: s.setError,
    clearError: s.clearError,
    assignClientRole: s.assignClientRole,
    resetCombatantMovement: s.resetCombatantMovement,
    togglePlayerMovement: s.togglePlayerMovement,
    setDefaultMovement: s.setDefaultMovement,
  }));

  useEffect(() => {
    // Em produção, buscaria clientes via list_connected_clients IPC.
    // Por enquanto, inicializa vazio.
  }, []);

  const handleAssignRole = async (
    clientId: string,
    role: string,
    sheetId?: string,
    movementOverride?: number
  ) => {
    setError(null);
    await assignClientRole({
      client_id: clientId,
      role: role as 'SPECTATOR' | 'PLAYER_OWNER',
      assigned_sheet_id: sheetId,
      max_movement_override: movementOverride,
    });
  };

  const handleResetMovement = async (battleId: string, combatantId: string) => {
    setError(null);
    await resetCombatantMovement({ battle_id: battleId, combatant_id: combatantId });
  };

  if (error) {
    return (
      <Card className="mx-auto mt-10 max-w-2xl p-6 text-center">
        <div className="mb-4 flex items-center justify-center gap-2">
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
          <h2 className="text-lg font-bold">Configurar Jogadores</h2>
          <p className="text-sm text-dm-muted">
            Gerencie papéis, fichas e limites de movimento dos jogadores conectados na Live.
          </p>
        </div>
        <Button variant="ghost" onClick={clearError} disabled={!error}>
          Limpar erro
        </Button>
      </div>

      {/* Configuração Global de Movimento */}
      <Panel className="bg-dm-elevated border border-dm-border p-4">
        <div className="mb-3 flex items-center gap-2">
          <RpgIcon name="game-icons:ruler" size={20} className="text-dm-accent-gold" />
          <span className="text-dm-primary text-sm font-semibold">Movimento em Combate</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs text-dm-muted">Deslocamento Máximo Padrão por Turno</label>
            <Select
              value={String(globalSettings.default_max_movement_per_turn)}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setDefaultMovement(isNaN(val) ? 9 : val);
              }}
              className="w-full text-xs"
            >
              {MOVEMENT_PRESETS.map((p) => (
                <option key={p.value} value={String(p.value)}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={globalSettings.allow_player_movement}
                onChange={(e) => togglePlayerMovement(e.target.checked)}
                className="rounded border-dm-border bg-dm-bg-interactive text-dm-accent-gold focus:ring-dm-accent-gold"
              />
              <label className="text-dm-primary cursor-pointer text-xs">
                Permitir que jogadores movam tokens no próprio turno
              </label>
            </div>
          </div>
        </div>
      </Panel>

      {/* Tabela de Jogadores Conectados */}
      <div className="flex-1">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-dm-primary text-sm font-semibold">
            Jogadores Conectados ({clients.length})
          </span>
        </div>

        {clients.length === 0 ? (
          <EmptyState
            icon="game-icons:users"
            title="Nenhum jogador conectado"
            description="Os jogadores precisam se conectar na Live para aparecer aqui."
            className="max-w-md"
          />
        ) : (
          <div className="space-y-2">
            {clients.map((client) => (
              <ClientCard
                key={client.client_id}
                client={client}
                onAssignRole={handleAssignRole}
                onResetMovement={handleResetMovement}
                isSaving={savingClientId === client.client_id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ConfigurePlayersPage;

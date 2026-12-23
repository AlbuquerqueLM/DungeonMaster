/* ============================================================================
   DungeonMaster — LiveTab (Passo 39/50)
   Aba de Modo Live & Rede: porta TCP, política de PV, limite de movimento,
   túnel cloudflared.
   ============================================================================ */

import { useState } from 'react';
import { Input, Select, Button } from '@shared/components/ui';
import { useSettingsStore } from '../store';
import type { AppSettingsDto } from '../types';

interface LiveTabProps {
  settings: AppSettingsDto;
}

export function LiveTab({ settings }: LiveTabProps) {
  const { saveSettings } = useSettingsStore((s) => ({
    saveSettings: s.saveSettings,
  }));

  const [livePort, setLivePort] = useState(settings.live_default_port.toString());
  const [maxMovement, setMaxMovement] = useState(settings.live_default_max_movement.toString());
  const [enemyHpVisibility, setEnemyHpVisibility] = useState(
    settings.graphics_fog_quality === 'HIGH' ? 'EXACT_NUMBERS' : 'HEALTH_STATUS_BAR_ONLY'
  );
  const [enablePublicTunnel, setEnablePublicTunnel] = useState(settings.live_auto_tunnel);
  const [publicTunnelPath, setPublicTunnelPath] = useState('');

  const handleSave = async () => {
    await saveSettings({
      live_default_port: parseInt(livePort, 10) || 8765,
      live_default_max_movement: parseFloat(maxMovement) || 9.0,
      live_auto_tunnel: enablePublicTunnel,
      graphics_fog_quality: enemyHpVisibility === 'EXACT_NUMBERS' ? 'HIGH' : 'MEDIUM',
    });
  };

  return (
    <div className="space-y-6">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Porta TCP Padrão</span>
        <span className="text-[10px] text-dm-muted">Porta do servidor Axum (Modo Live)</span>
      </div>
      <Input
        type="number"
        value={livePort}
        onChange={(e) => setLivePort(e.target.value)}
        placeholder="8765"
        className="w-48 text-xs"
      />

      <div className="mb-2 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">PV dos Inimigos (Padrão)</span>
        <span className="text-[10px] text-dm-muted">Política de exibição de PV de inimigos</span>
      </div>
      <Select
        value={enemyHpVisibility}
        onChange={(e) =>
          setEnemyHpVisibility(
            e.target.value as 'HIDDEN' | 'HEALTH_STATUS_BAR_ONLY' | 'EXACT_NUMBERS'
          )
        }
        className="w-48 text-xs"
      >
        {[
          { value: 'HIDDEN', label: 'Oculto' },
          { value: 'HEALTH_STATUS_BAR_ONLY', label: 'Apenas Barra de Vida' },
          { value: 'EXACT_NUMBERS', label: 'Valores Exatos' },
        ].map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>

      <div className="mb-2 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Limite de Movimento por Turno</span>
        <span className="text-[10px] text-dm-muted">Unidades ou quadrados padrão</span>
      </div>
      <Input
        type="number"
        value={maxMovement}
        onChange={(e) => setMaxMovement(e.target.value)}
        placeholder="9.0"
        className="w-48 text-xs"
      />

      <div className="mb-2 flex items-center gap-2">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={enablePublicTunnel}
            onChange={(e) => setEnablePublicTunnel(e.target.checked)}
            className="rounded border-dm-border bg-dm-bg-interactive text-dm-accent-gold focus:ring-dm-accent-gold"
          />
          <label className="text-dm-primary cursor-pointer text-xs">
            Tentar Túnel Reverso Público (cloudflared)
          </label>
        </div>
      </div>

      {enablePublicTunnel && (
        <div className="space-y-2">
          <label className="text-[10px] text-dm-muted">Caminho do Binário cloudflared</label>
          <Input
            type="text"
            value={publicTunnelPath}
            onChange={(e) => setPublicTunnelPath(e.target.value)}
            placeholder="/usr/local/bin/cloudflared"
            className="w-64 text-xs"
          />
        </div>
      )}

      <div className="mb-2 flex items-center gap-2">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={true}
            disabled
            className="cursor-not-allowed rounded border-dm-border bg-dm-bg-interactive text-dm-accent-gold opacity-50 focus:ring-dm-accent-gold"
          />
          <label className="cursor-pointer text-xs text-dm-muted opacity-50">
            Permitir que Jogadores Movam Tokens no Próprio Turno
          </label>
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <Button variant="primary-gold" size="sm" onClick={handleSave}>
          Salvar Configurações de Live
        </Button>
      </div>
    </div>
  );
}

export default LiveTab;

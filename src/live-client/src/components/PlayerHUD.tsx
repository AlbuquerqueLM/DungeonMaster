/* ============================================================================
   DungeonMaster — PlayerHUD (Passo 35/50)
   Rodapé da visão do espectador com controles de conexão e identificação.
   ============================================================================ */

import { useState } from 'react';
import { Button } from '@shared/components/ui/Button';
import { Badge } from '@shared/components/ui/Badge';
import type { LiveClientRole } from '../types';

interface PlayerHUDProps {
  role: LiveClientRole | null;
  sessionCode: string | null;
  onDisconnect: () => void;
}

export function PlayerHUD({ role, sessionCode, onDisconnect }: PlayerHUDProps) {
  const [copied, setCopied] = useState(false);

  const handleCopySession = () => {
    if (!sessionCode) return;
    navigator.clipboard.writeText(sessionCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex items-center gap-4 text-xs text-dm-muted">
      <span className="text-dm-secondary">DungeonMaster Live • v1.0</span>

      <div className="flex items-center gap-2">
        <span className="text-dm-secondary">Papel:</span>
        <Badge
          variant={role === 'PLAYER_OWNER' ? 'emerald' : role === 'SPECTATOR' ? 'slate' : 'slate'}
          className="text-[10px]"
        >
          {role === 'PLAYER_OWNER' ? 'Jogador' : role === 'SPECTATOR' ? 'Espectador' : 'Espectador'}
        </Badge>
      </div>

      <div className="h-4 w-px bg-[#33415a]" />

      <div className="flex items-center gap-2">
        <span className="text-dm-secondary">Sessão:</span>
        <span className="text-dm-primary w-24 max-w-[80px] truncate font-mono text-xs">
          {sessionCode ?? '—'}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopySession}
          className="px-2 py-1 text-xs"
          title="Copiar código da sessão"
        >
          {copied ? '✓' : '📋'}
        </Button>
      </div>

      <div className="h-4 w-px bg-[#33415a]" />

      <Button
        variant="outline"
        size="sm"
        onClick={onDisconnect}
        className="hover:text-dm-accent-crimson/80 text-xs text-dm-accent-crimson"
      >
        Sair
      </Button>
    </div>
  );
}

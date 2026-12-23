/* ============================================================================
   DungeonMaster — PlayerIdentificationGate (Passo 35/50)
   Tela de identificação do jogador antes de conectar ao servidor Live.
   Solicita nome e código da sessão, com suporte a pré-preenchimento via
   query param ?token=... (QR Code ou link direto).
   ============================================================================ */

import { useState, useEffect } from 'react';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import { RpgIcon } from '@shared/components/icons/RpgIcon';

interface PlayerIdentificationGateProps {
  onIdentify: (displayName: string, sessionCode: string) => void;
  error: string | null;
  isIdentifying: boolean;
}

export function PlayerIdentificationGate({
  onIdentify,
  error,
  isIdentifying,
}: PlayerIdentificationGateProps) {
  const [displayName, setDisplayName] = useState('');
  const [sessionCode, setSessionCode] = useState('');

  useEffect(() => {
    // Tenta extrair o código da sessão da query string (?token=...)
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    if (token) {
      setSessionCode(token);
    }
    // Foco automático no campo de nome.
    const el = document.getElementById('player-name-input');
    el?.focus();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !sessionCode.trim()) return;
    onIdentify(displayName.trim(), sessionCode.trim());
  };

  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#0a0a0a] p-8">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center justify-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-dm-border-subtle bg-dm-bg-interactive">
            <RpgIcon name="game-icons:medal" size={40} className="text-dm-accent-gold" />
          </div>
          <h1 className="text-dm-primary mb-2 text-2xl font-bold">DungeonMaster Live</h1>
          <p className="text-sm text-dm-muted">Identifique-se para entrar na sessão ao vivo</p>
        </div>

        <div className="bg-dm-elevated rounded-lg border border-dm-border-subtle p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-medium text-dm-muted">Nome / Apelido</label>
              <Input
                id="player-name-input"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Seu nome na mesa"
                disabled={isIdentifying}
                className="w-full"
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-dm-muted">Código da Sessão</label>
              <Input
                type="text"
                value={sessionCode}
                onChange={(e) => setSessionCode(e.target.value)}
                placeholder="Ex: DM-8492"
                disabled={isIdentifying}
                className="w-full"
              />
              <p className="text-[10px] text-dm-muted">
                Código curto (ex: DM-8492) enviado pelo narrador ou via QR Code.
              </p>
            </div>

            {error && (
              <div className="bg-dm-accent-crimson/10 border-dm-accent-crimson/20 flex items-center gap-2 rounded border p-2 text-xs text-dm-accent-crimson">
                <RpgIcon name="game-icons:alert" size={14} />
                {error}
              </div>
            )}

            <Button
              type="submit"
              variant="primary-gold"
              size="sm"
              disabled={isIdentifying || !displayName.trim() || !sessionCode.trim()}
              className="w-full"
            >
              {isIdentifying ? 'Conectando...' : 'Entrar na Sessão'}
            </Button>
          </form>
        </div>

        <div className="mt-6 text-center text-xs text-dm-muted">
          <p>Dicas:</p>
          <ul className="mt-2 space-y-1 text-left">
            <li>• Peça o código da sessão ao narrador</li>
            <li>• Ou escaneie o QR Code no painel do GM</li>
            <li>• Sua conexão será reconectada automaticamente se cair</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   DungeonMaster — PlayerWhisperDrawer (Passo 37/50 — Live Client)
   Gaveta de chat privado para o navegador do jogador. Exibe sussurros
   recebidos do narrador com campo de resposta rápida para enviar mensagens
   secretas de volta ao mestre sem interromper a mesa.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { Drawer } from '@shared/components/ui/Drawer';
import { Button } from '@shared/components/ui/Button';

interface PlayerWhisperDrawerProps {
  messages: Array<{ id: string; sender: string; message: string; timestamp: string }>;
  onClose: () => void;
}

export function PlayerWhisperDrawer({ messages, onClose }: PlayerWhisperDrawerProps) {
  const [isOpen, setIsOpen] = useState(messages.length > 0);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setIsOpen(messages.length > 0);
  }, [messages.length]);

  const handleSendReply = async () => {
    if (!replyText.trim()) return;
    setSending(true);
    try {
      // Nota: O envio real da resposta privada seria via WebSocket (SEND_CHAT_REPLY).
      // A integração completa com o socket do live-client fica para o Passo 38/50.
      setReplyText('');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendReply();
    }
  };

  if (!isOpen) return null;

  return (
    <Drawer
      open={isOpen}
      onClose={() => {
        setIsOpen(false);
        onClose();
      }}
      title="Sussurro do Narrador"
    >
      <div className="flex flex-col gap-3">
        <div className="flex-1 space-y-3 overflow-y-auto pr-2">
          {messages.length === 0 ? (
            <p className="py-4 text-center text-[10px] text-dm-muted/60">
              Sem sussurros não lidos.
            </p>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="flex max-w-[85%] gap-2">
                <div className="bg-dm-accent-crimson/10 border-dm-accent-crimson/30 rounded-lg rounded-bl-xl rounded-tl-xl rounded-tr-xl border px-3 py-2 text-xs leading-snug text-dm-accent-crimson">
                  <p>{msg.message}</p>
                  <span className="text-dm-accent-crimson/60 mt-1 block text-[9px]">
                    {msg.sender} •{' '}
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex gap-2 border-t border-dm-border-subtle pt-3">
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Resposta secreta ao narrador… (Enter para enviar)"
            className="dm-bg-interactive dm-text-primary focus:dm-border-gold focus:ring-gold/20 flex-1 resize-none rounded-lg border border-dm-border-subtle px-3 py-2 text-xs focus:outline-none"
            rows={2}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleSendReply}
            disabled={!replyText.trim() || sending}
            leftIcon="➤"
          >
            Enviar
          </Button>
        </div>
        <p className="text-center text-[9px] text-dm-muted">
          Sua resposta é enviada apenas ao narrador. Os outros jogadores não veem esta mensagem.
        </p>
      </div>
    </Drawer>
  );
}

export default PlayerWhisperDrawer;

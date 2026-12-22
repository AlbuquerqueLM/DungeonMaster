/* ============================================================================
   DungeonMaster — ReadAloudBox (Passo 20/50)
   Box de narração inicial (read-aloud) com borda dourada e tipografia
   serifada/itálica, contendo o texto descritivo para o narrador ler em voz
   alta quando a party chega ao local pela primeira vez.
   ============================================================================ */

import { useCallback } from 'react';
import { Button } from '@shared/components/ui';

interface ReadAloudBoxProps {
  text: string;
  onCopy: () => void;
  onProject: () => void;
  className?: string;
}

export function ReadAloudBox({ text, onCopy, onProject, className }: ReadAloudBoxProps) {
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text);
    onCopy();
  }, [text, onCopy]);

  if (!text?.trim()) {
    return (
      <div
        className={['dm-bg-obsidian dm-border-subtle rounded-md border p-4', className]
          .filter(Boolean)
          .join('')}
      >
        <div className="dm-flex dm-items-center mb-3 gap-2">
          <span className="dm-text-[10px] dm-text-muted uppercase">Narração Inicial</span>
          <span className="dm-text-[10px] dm-accent-gold">Opcional</span>
        </div>
        <div className="dm-text-muted dm-text-[10px] py-4 text-center italic">
          Sem texto de narração inicial definido para este lugar.
        </div>
      </div>
    );
  }

  return (
    <div
      className={[
        'dm-bg-obsidian dm-border-strong dm-border-gold rounded-md border p-5 shadow-lg',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      <div className="dm-flex dm-items-center mb-3 gap-2">
        <span className="dm-text-[10px] dm-text-muted flex-1 uppercase">
          Narração Inicial (Read-Aloud)
        </span>
        <span className="dm-text-[10px] dm-accent-gold dm-font-mono">Ler em voz alta</span>
      </div>

      <div className="dm-serif dm-text-lg dm-text-primary mb-4 italic leading-relaxed">
        "{text}"
      </div>

      <div className="dm-flex dm-items-center gap-2">
        <Button variant="outline" size="sm" onClick={handleCopy} className="dm-text-xs">
          Copiar Texto
        </Button>
        <Button variant="primary-gold" size="sm" onClick={onProject} className="dm-text-xs">
          Projetar no Live
        </Button>
      </div>
    </div>
  );
}

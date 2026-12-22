/* ============================================================================
   DungeonMaster — ResidentNpcsPanel (Passo 20/50)
   Painel direito com cards interativos de NPCs residentes no lugar atual,
   com preview rápido via drawer e botão para vincular/criar NPC.
   ============================================================================ */

import { useLocationStore } from '../store';
import type { ResidentNpc } from '../types';

interface ResidentNpcsPanelProps {
  className?: string;
}

export function ResidentNpcsPanel({ className }: ResidentNpcsPanelProps) {
  const { details, activeLocation } = useLocationStore((s) => ({
    details: s.details,
    activeLocation: s.activeLocation,
  }));

  const npcs: ResidentNpc[] = details?.resident_npcs ?? [];

  if (!activeLocation) {
    return (
      <div
        className={[
          'dm-bg-obsidian dm-border-subtle flex flex-col gap-3 rounded-md border p-4',
          className,
        ]
          .filter(Boolean)
          .join('')}
      >
        <div className="dm-flex dm-items-center mb-2 gap-2">
          <span className="dm-text-[10px] dm-text-muted uppercase">Habitantes</span>
        </div>
        <div className="dm-text-muted dm-text-xs text-center">
          Selecione um lugar para ver seus moradores.
        </div>
      </div>
    );
  }

  return (
    <div
      className={['dm-bg-obsidian dm-border-subtle flex h-full flex-col overflow-hidden', className]
        .filter(Boolean)
        .join('')}
    >
      <div className="dm-border-subtle flex items-center justify-between border-b px-4 py-3">
        <h3 className="dm-font-display dm-text-sm dm-text-primary">Habitantes & NPCs</h3>
        <span className="dm-flex dm-items-center dm-bg-accent-emerald/10 dm-border-emerald/20 gap-1 rounded-md border px-2 py-0.5">
          <span className="dm-bg-accent-emerald h-2 w-2 rounded-full" />
          <span className="dm-text-[10px] dm-accent-emerald">{npcs.length}</span>
        </span>
      </div>

      <div className="flex-1 overflow-auto p-3">
        {npcs.length === 0 ? (
          <div className="dm-flex dm-flex-col dm-items-center dm-justify-center dm-text-center py-12">
            <span className="dm-text-muted dm-text-xs">Nenhum NPC residente</span>
            <button
              onClick={() => {
                // Abrir modal de criação de NPC vinculado
              }}
              className="dm-text-xs dm-text-primary mt-2 hover:underline"
            >
              + Vincular / Criar NPC neste lugar
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {npcs.map((npc) => (
              <div
                key={npc.id}
                className={[
                  'dm-bg-interactive dm-border-subtle dm-cursor-pointer hover:dm-bg-elevated hover:dm-border-gold rounded-md border p-3 transition-colors',
                ].join('')}
              >
                <div className="dm-flex dm-items-center dm-justify-between mb-1">
                  <span className="dm-font-mono dm-text-xs dm-text-primary">{npc.name}</span>
                  <Badge
                    variant={npc.status === 'alive' ? 'emerald' : 'crimson'}
                    size="sm"
                    label={npc.status === 'alive' ? 'Vivo' : 'Morto'}
                  />
                </div>
                {npc.occupation && (
                  <div className="dm-text-[10px] dm-text-muted truncate">{npc.occupation}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="dm-border-subtle border-t pt-3">
        <button
          onClick={() => {
            // Vincular/criar NPC
          }}
          className="dm-flex dm-items-center dm-justify-center dm-w-full dm-bg-accent-gold/10 dm-border-gold dm-rounded-md dm-px-3 dm-py-2 dm-text-xs dm-accent-gold hover:dm-bg-accent-gold/20 transition-colors"
        >
          + Vincular / Criar NPC neste lugar
        </button>
      </div>
    </div>
  );
}

function Badge({ variant, size, label }: { variant: string; size: string; label: string }) {
  const variantClasses: Record<string, string> = {
    default: 'dm-bg-interactive dm-border-subtle dm-text-secondary',
    outline: 'dm-border-strong dm-text-secondary hover:dm-border-gold hover:dm-text-primary',
    gold: 'dm-bg-accent-gold/10 dm-border-gold/20 dm-text-accent-gold',
    emerald: 'dm-bg-accent-emerald/10 dm-border-emerald/20 dm-text-accent-emerald',
    crimson: 'dm-bg-accent-crimson/10 dm-border-crimson/20 dm-text-accent-crimson',
  };
  const sizeClasses: Record<string, string> = {
    sm: 'dm-px-2 dm-py-0.5 dm-text-[10px]',
    md: 'dm-px-3 dm-py-1 dm-text-xs',
  };
  return (
    <span
      className={[
        'dm-rounded-full dm-border dm-font-mono transition-colors',
        variantClasses[variant] || variantClasses.default,
        sizeClasses[size] || sizeClasses.sm,
      ].join('')}
    >
      {label}
    </span>
  );
}

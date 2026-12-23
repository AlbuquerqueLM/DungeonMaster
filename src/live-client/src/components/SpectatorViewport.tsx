/* ============================================================================
   DungeonMaster — SpectatorViewport (Passo 35/50)
   Viewport principal do espectador. Renderiza a cena ativa conforme definido
   pelo narrador: mapa mundial, regional, batalha ativa ou tela de espera.
   ============================================================================ */

import { RpgIcon } from '@shared/components/icons/RpgIcon';
import { EmptyState } from '@shared/components/ui/EmptyState';
import type { SanitizedCombatantDto, ProjectionScene } from '../types';

interface SpectatorViewportProps {
  scene: ProjectionScene;
  combatants: SanitizedCombatantDto[];
  activeCombatantId: string | null;
}

export function SpectatorViewport({
  scene,
  combatants,
  activeCombatantId,
}: SpectatorViewportProps) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#0a0a0a]">
      {scene === 'LOCKED_COVER' && (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#0f0f12] p-8">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-dm-border-subtle bg-[#17171e]">
            <RpgIcon name="game-icons:scroll" size={48} className="text-dm-muted/30" />
          </div>
          <h2 className="text-dm-primary mb-2 text-2xl font-bold">Aguardando o Narrador…</h2>
          <p className="max-w-md text-center text-dm-muted">
            A sessão ao vivo está em modo de capa. O narrador ainda não selecionou uma cena para
            compartilhar com os jogadores.
          </p>
        </div>
      )}

      {scene === 'WORLD_MAP' && (
        <div className="flex h-full w-full items-center justify-center bg-[#17171e] p-4">
          <div className="flex h-full w-full items-center justify-center rounded border border-dm-border-subtle bg-dm-bg-interactive p-4">
            <EmptyState
              icon="game-icons:world-map"
              title="Mapa Mundi"
              description="O mapa mundi está sendo compartilhado pelo narrador."
              className="max-w-lg"
            />
          </div>
        </div>
      )}

      {typeof scene !== 'string' && scene.kind === 'REGIONAL_MAP' && (
        <div className="flex h-full w-full items-center justify-center bg-[#17171e] p-4">
          <div className="flex h-full w-full items-center justify-center rounded border border-dm-border-subtle bg-dm-bg-interactive p-4">
            <EmptyState
              icon="game-icons:map"
              title="Mapa Regional"
              description="O mapa regional está sendo compartilhado pelo narrador."
              className="max-w-lg"
            />
          </div>
        </div>
      )}

      {scene === 'ACTIVE_BATTLE' && (
        <div className="relative h-full w-full bg-[#0a0a0a]">
          {/* Camada de névoa de guerra opaca sobre áreas não exploradas */}
          <div className="pointer-events-none absolute inset-0 z-10 bg-[#000]/95" />

          {/* Camada do tabuleiro com tokens e condições */}
          <div className="relative h-full w-full overflow-hidden bg-[#0f0f12]">
            {/* Grid sutil */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `linear-gradient(var(--dm-border-subtle) 1px, transparent 1px),
                linear-gradient(90deg, var(--dm-border-subtle) 1px, transparent 1px)`,
                backgroundSize: '40px 40px',
                opacity: 0.3,
              }}
            />

            {/* Tokens dos combatentes */}
            {combatants.map((c) => (
              <div
                key={c.id}
                className="group absolute z-20 flex cursor-pointer items-center justify-center rounded border-2"
                style={{
                  left: `${c.grid_x * 32 - 16}px`,
                  top: `${c.grid_y * 32 - 16}px`,
                  width: `${c.width_cells * 32}px`,
                  height: `${c.height_cells * 32}px`,
                  borderColor:
                    c.faction === 'PARTY'
                      ? '#fbbf24'
                      : c.faction === 'ENEMY'
                        ? '#dc2626'
                        : c.faction === 'ALLY'
                          ? '#4a90e2'
                          : '#94a3b8',
                }}
              >
                {/* Ícone do token */}
                <div
                  className="flex h-full w-full items-center justify-center text-xs font-bold text-white"
                  style={{ textShadow: '0 1px 1px rgba(0,0,0,0.8)' }}
                >
                  {c.token_path?.charAt(0)?.toUpperCase() || '?'}
                </div>

                {/* Barra de vida sobre o token */}
                <div className="absolute bottom-[-6px] left-0 right-0 h-1 overflow-hidden rounded-full bg-gray-800">
                  <div
                    className="h-full bg-green-500"
                    style={{
                      width:
                        c.hp_display.kind === 'EXACT'
                          ? Math.max(0, (c.hp_display.current / c.hp_display.max) * 100)
                          : c.hp_display.kind === 'STATUS_BAR_ONLY'
                            ? c.hp_display.level === 'HEALTHY'
                              ? 100
                              : c.hp_display.level === 'WOUNDED'
                                ? 60
                                : c.hp_display.level === 'CRITICALLY_WOUNDED'
                                  ? 30
                                  : 0
                            : 0,
                    }}
                  ></div>
                </div>

                {/* Nome do combatente */}
                <div className="text-dm-primary absolute left-1/2 top-[-18px] -translate-x-1/2 whitespace-nowrap text-[10px] font-bold drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
                  {c.name}
                </div>

                {/* Efeito de seleção se for o turno ativo */}
                {c.id === activeCombatantId && (
                  <div className="pointer-events-none absolute -inset-1 animate-pulse rounded-lg border-2 border-yellow-500" />
                )}

                {/* Condição ativa (se houver) */}
                {c.conditions.length > 0 && c.conditions[0] && (
                  <div className="absolute left-1/2 top-[-22px] flex -translate-x-1/2 flex-col items-center gap-1">
                    <div className="text-shadow rounded bg-dm-accent-crimson px-1.5 py-0.5 text-[9px] uppercase text-white">
                      {c.conditions[0].name}
                    </div>
                    {c.conditions[0].remaining_duration !== null && (
                      <div className="border-dm-accent-crimson/50 rounded border bg-[#17171e] px-1.5 py-0.5 text-[9px] text-dm-accent-crimson">
                        {c.conditions[0].remaining_duration}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

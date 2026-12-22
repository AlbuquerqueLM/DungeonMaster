/* ============================================================================
   DungeonMaster — RegionalMapCanvas (Passo 19/50)
   Wrapper do CartographyCanvas reutilizado para mapas regionais.
   Renderiza o mapa ativo na engine cartográfica polimórfica (PixiJS v8),
   com suporte a pins, territórios, rotas e vínculo com locations.
   ============================================================================ */

import { useCampaignStore } from '@core/campaigns';
import { useRegionalMapStore } from '../store';
import { CartographyCanvas } from '../../world-map/components';

interface RegionalMapCanvasProps {
  className?: string;
}

export function RegionalMapCanvas({ className }: RegionalMapCanvasProps) {
  const { activeMap } = useRegionalMapStore();
  const { activeCampaignId } = useCampaignStore();

  if (!activeCampaignId) {
    return (
      <div
        className={[
          'dm-bg-obsidian flex h-full w-full flex-col items-center justify-center p-6',
          className,
        ]
          .filter(Boolean)
          .join('')}
      >
        <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-8 text-center">
          <div className="dm-text-muted dm-text-sm">Selecione uma Campanha</div>
          <div className="dm-text-xs dm-text-muted mt-1">
            Escolha uma campanha para abrir mapas regionais.
          </div>
        </div>
      </div>
    );
  }

  if (!activeMap) {
    return (
      <div
        className={[
          'dm-bg-obsidian flex h-full w-full flex-col items-center justify-center p-6',
          className,
        ]
          .filter(Boolean)
          .join('')}
      >
        <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-8 text-center">
          <div className="dm-text-muted dm-text-sm">Selecione um Mapa Regional</div>
          <div className="dm-text-xs dm-text-muted mt-1">
            Use o gerenciador de arquivos à esquerda para abrir ou criar um mapa regional.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={['dm-bg-obsidian flex h-full w-full flex-col overflow-hidden', className]
        .filter(Boolean)
        .join('')}
    >
      <CartographyCanvas
        map={activeMap as unknown as Parameters<typeof CartographyCanvas>[0]['map']}
        className="flex-1"
      />
    </div>
  );
}

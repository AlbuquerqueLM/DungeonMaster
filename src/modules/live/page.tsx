/* ============================================================================
   DungeonMaster — Bridge: Página de Live (Passo 32/50 + 34/50 + 36/50)
   Tela de controle de transmissão remota, Visão do Espectador e Envio de Imagens.
   ============================================================================ */

import { useCampaignStore } from '@core/campaigns';
import { OpenLivePage } from '../live/open-live';
import { SpectatorControlPage } from '../live/spectator-view';
import { SendImagesPage } from '../live/send-images';
import { SendMessagePage } from '../live/send-message';
import { ConfigurePlayersPage } from '../live/configure-players';

export function LivePage() {
  const { activeCampaignId } = useCampaignStore();

  if (!activeCampaignId) {
    return (
      <div className="dm-card mx-auto mt-10 max-w-2xl p-6 text-center">
        <p className="text-dm-muted">Selecione uma campanha para iniciar uma sessão Live.</p>
      </div>
    );
  }

  return (
    <div className="dm-bg-obsidian dm-border-subtle flex h-full flex-col gap-4 rounded-lg border p-4">
      <OpenLivePage campaignId={activeCampaignId} />
      <SpectatorControlPage />
      <SendImagesPage />
      <SendMessagePage />
      <ConfigurePlayersPage />
    </div>
  );
}

/* ============================================================================
   DungeonMaster — App (Passo 05/50 + 40/50)
   Casca principal da aplicação com TanStack Query provider e AppShell.
   Inclui o widget global de rolagem de dados (Ctrl+D).
   ============================================================================ */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from '@shared/components/layout';
import { GlobalDiceRollerWidget } from '@modules/dice';
import { ToastContainer } from '@shared/components/ui/ToastContainer';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
    },
  },
});

/* ============================================================================
   Dados simulados de campanha ativa (Passo 05/50)
   Será substituído por dados reais do backend nas próximas etapas.
   ============================================================================ */

const MOCK_ACTIVE_CAMPAIGN = {
  id: 'camp_001',
  name: 'Campanha dos Reinos Perdidos',
  system: 'ADD_2E',
};

const MOCK_LIVE_ACTIVE = false;
const MOCK_COMBATANTS_COUNT = 4;

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastContainer />
      <AppShell
        activeCampaignId={MOCK_ACTIVE_CAMPAIGN.id}
        activeCampaignName={MOCK_ACTIVE_CAMPAIGN.name}
        activeCampaignSystem={MOCK_ACTIVE_CAMPAIGN.system}
        liveActive={MOCK_LIVE_ACTIVE}
        combatantsCount={MOCK_COMBATANTS_COUNT}
      />

      {/* Widget de dados flutuante (Ctrl+D) */}
      <GlobalDiceRollerWidget />
    </QueryClientProvider>
  );
}

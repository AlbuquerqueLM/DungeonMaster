/* ============================================================================
   DungeonMaster — ReconnectionBanner (Passo 35/50)
   Banner discreto exibido quando a conexão WebSocket está sendo reestabelecida.
   ============================================================================ */

import { RpgIcon } from '@shared/components/icons/RpgIcon';

export function ReconnectionBanner() {
  return (
    <div className="border-dm-accent-crimson/30 flex items-center gap-2 rounded-md border bg-dm-bg-interactive px-4 py-2 text-xs text-dm-accent-crimson shadow-lg">
      <div className="flex items-center gap-1">
        <div className="h-2 w-2 animate-pulse rounded-full bg-dm-accent-crimson" />
        <span className="font-medium">Reconectando à mesa...</span>
      </div>
      <RpgIcon name="game-icons:hourglass" size={14} className="animate-spin" />
    </div>
  );
}

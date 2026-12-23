/* ============================================================================
   DungeonMaster — Toast Container (Passo 45/50)
   Container que renderiza todas as notificações toast ativas no canto
   superior direito da tela.
   ============================================================================ */

import { useToastStore } from '@core/notifications';
import { Toast } from '@shared/components/ui/Toast';

export function ToastContainer() {
  const { toasts } = useToastStore((s) => ({
    toasts: s.toasts,
  }));

  // Ordena: mais recentes primeiro
  const sorted = [...toasts].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex flex-col gap-2">
      {sorted.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <Toast toast={toast} />
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
   DungeonMaster — Session State Restorer (Passo 45/50)
   Persiste de forma leve no estado local da campanha: quais abas estavam
   abertas no WorkspaceTabs, qual aba estava em foco e o estado de
   zoom/posição de câmera do Mapa Mundi e da Batalha Atual.
   Ao reabrir o DungeonMaster, restaura exatamente o ambiente de trabalho
   onde o narrador parou na última sessão.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Tipos
   -------------------------------------------------------------------------- */

export type NavTabId = string;

export interface TabState {
  id: NavTabId;
  label: string;
  icon: string;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export interface SessionState {
  openTabIds: NavTabId[];
  activeTabId: NavTabId | null;
  pinnedTabIds: Set<NavTabId>;
  cameraStates: Map<NavTabId, CameraState>;
  lastActiveCampaignId: string | null;
  lastSavedAt: number; // timestamp em ms
}

/* --------------------------------------------------------------------------
   SessionStateRestorer.
   -------------------------------------------------------------------------- */

export class SessionStateRestorer {
  private storageKey: string;

  constructor(storageKey = 'dm-session-state') {
    this.storageKey = storageKey;
  }

  /* --------------------------------------------------------------------------
     Salva o estado atual da sessão no localStorage.
     Chamado periodicamente ou antes do encerramento.
     -------------------------------------------------------------------------- */

  saveSessionState(state: SessionState): void {
    try {
      const payload: SessionStatePayload = {
        openTabIds: state.openTabIds,
        activeTabId: state.activeTabId,
        pinnedTabIds: Array.from(state.pinnedTabIds),
        cameraStates: Object.fromEntries(state.cameraStates),
        lastActiveCampaignId: state.lastActiveCampaignId,
        lastSavedAt: Date.now(),
      };
      localStorage.setItem(this.storageKey, JSON.stringify(payload));
    } catch (err) {
      console.error('[SessionStateRestorer] Falha ao salvar estado:', err);
    }
  }

  /* --------------------------------------------------------------------------
     Carrega o estado salvo do localStorage.
     Retorna null se não houver estado salvo.
     -------------------------------------------------------------------------- */

  loadSessionState(): SessionState | null {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return null;

      const payload: SessionStatePayload = JSON.parse(raw);
      return {
        openTabIds: payload.openTabIds ?? [],
        activeTabId: payload.activeTabId ?? null,
        pinnedTabIds: new Set(payload.pinnedTabIds ?? []),
        cameraStates: new Map(Object.entries(payload.cameraStates ?? {})),
        lastActiveCampaignId: payload.lastActiveCampaignId ?? null,
        lastSavedAt: payload.lastSavedAt ?? 0,
      };
    } catch (err) {
      console.error('[SessionStateRestorer] Falha ao carregar estado:', err);
      return null;
    }
  }

  /* --------------------------------------------------------------------------
     Limpa o estado salvo (chamado após restauração bem-sucedida ou logout).
     -------------------------------------------------------------------------- */

  clearSessionState(): void {
    try {
      localStorage.removeItem(this.storageKey);
    } catch (err) {
      console.error('[SessionStateRestorer] Falha ao limpar estado:', err);
    }
  }
}

/* --------------------------------------------------------------------------
   Payload serializável para localStorage.
   -------------------------------------------------------------------------- */

interface SessionStatePayload {
  openTabIds: NavTabId[];
  activeTabId: NavTabId | null;
  pinnedTabIds: NavTabId[];
  cameraStates: Record<NavTabId, CameraState>;
  lastActiveCampaignId: string | null;
  lastSavedAt: number;
}

/* --------------------------------------------------------------------------
   Instância global (singleton).
   -------------------------------------------------------------------------- */

let globalSessionRestorer: SessionStateRestorer | null = null;

export function getSessionStateRestorer(): SessionStateRestorer {
  if (!globalSessionRestorer) {
    globalSessionRestorer = new SessionStateRestorer();
  }
  return globalSessionRestorer;
}

export function destroySessionStateRestorer(): void {
  globalSessionRestorer = null;
}

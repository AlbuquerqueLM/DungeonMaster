/* ============================================================================
   DungeonMaster — Toast Store (Passo 45/50)
   Zustand store para notificações toast não-intrusivas com opções de retry.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  action?: ToastAction;
  duration?: number; // ms, 0 = não auto-fechar
  timestamp: number;
}

export interface ToastStore {
  toasts: Toast[];

  addToast: (toast: Omit<Toast, 'id' | 'timestamp'>) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;
}

const generateId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export const useToastStore = create<ToastStore>()(
  immer((set, get) => ({
    toasts: [],

    addToast: (toast) => {
      const id = generateId();
      const now = Date.now();
      set((state) => {
        state.toasts.push({ ...toast, id, timestamp: now });
        // Limita a 5 toasts simultâneos
        if (state.toasts.length > 5) {
          state.toasts.shift();
        }
      });

      // Auto-remove after duration
      if (toast.duration && toast.duration > 0) {
        setTimeout(() => {
          get().removeToast(id);
        }, toast.duration);
      }
    },

    removeToast: (id) => {
      set((state) => {
        state.toasts = state.toasts.filter((t) => t.id !== id);
      });
    },

    clearToasts: () => {
      set({ toasts: [] });
    },
  }))
);

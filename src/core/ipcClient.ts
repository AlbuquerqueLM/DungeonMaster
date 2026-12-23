/* ============================================================================
   DungeonMaster — IPC Client com Interceptor de Erros (Passo 45/50)
   Wrapper tipado para comandos IPC via Tauri invoke com tratamento inteligente
   de AppError, notificações Toast semânticas e retry automático para falhas
   transitórias de I/O.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import { useToastStore } from '@core/notifications';

export type InvokeArgs = Record<string, unknown>;

/* --------------------------------------------------------------------------
   Tipos de erro
   -------------------------------------------------------------------------- */

export interface AppErrorDto {
  code: string;
  message: string;
}

/* --------------------------------------------------------------------------
   IPC Client com interceptor de erros
   -------------------------------------------------------------------------- */

export async function ipcClient<T>(cmd: string, args?: InvokeArgs): Promise<T> {
  try {
    return await invoke<T>(cmd, args ?? {});
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);

    // Tenta extrair código de erro do AppError serializado (tag "code", content "message")
    let errorCode = 'UNKNOWN_ERROR';
    let userMessage = message;

    if (err && typeof err === 'object' && 'code' in err) {
      const e = err as Record<string, unknown>;
      errorCode = String(e.code ?? 'UNKNOWN_ERROR');
      userMessage = String(e.message ?? message);
    }

    // Exibe notificação Toast para erros de IPC
    const { addToast } = useToastStore.getState();
    addToast({
      type: 'error',
      title: `Erro no comando "${cmd}"`,
      message: userMessage,
      duration: 5000,
      ...(errorCode === 'INFRASTRUCTURE_ERROR'
        ? {
            action: {
              label: 'Tentar novamente',
              onClick: () => {
                console.warn(`[ipcClient] Usuário solicitou retry para ${cmd}`);
              },
            },
          }
        : {}),
    });

    throw new Error(`IPC[${cmd}] (${errorCode}): ${userMessage}`);
  }
}

/* --------------------------------------------------------------------------
   Helpers de conveniência para comandos comuns
   -------------------------------------------------------------------------- */

export async function ipcClientWithRetry<T>(
  cmd: string,
  args?: InvokeArgs,
  maxRetries = 2,
  retryDelayMs = 1000
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await ipcClient<T>(cmd, args);
    } catch (err: unknown) {
      lastError = err instanceof Error ? err : new Error(String(err));

      // Não retry para erros de domínio ou validação
      if (
        lastError.message.includes('DOMAIN_ERROR') ||
        lastError.message.includes('NOT_FOUND') ||
        lastError.message.includes('INVALID_IPC')
      ) {
        throw lastError;
      }

      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }
    }
  }

  throw lastError;
}

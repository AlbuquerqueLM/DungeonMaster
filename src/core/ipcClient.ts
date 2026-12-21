import { invoke } from '@tauri-apps/api/core';

export type InvokeArgs = Record<string, unknown>;

export async function ipcClient<T>(cmd: string, args?: InvokeArgs): Promise<T> {
  try {
    return await invoke<T>(cmd, args ?? {});
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`IPC[${cmd}]: ${message}`);
  }
}

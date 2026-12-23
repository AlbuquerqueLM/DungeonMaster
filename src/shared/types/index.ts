export interface SystemInfo {
  app_version: string;
  os_arch: string;
  os_family: string;
  available_memory_mb: number;
  tokio_runtime: boolean;
}

export * from './liveProtocol';

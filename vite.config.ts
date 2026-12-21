import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vitejs.dev/config/
// Nota (Tauri v2): a integração com o Tauri ocorre via tauri.conf.json
// (devUrl / frontendDist / beforeDevCommand / beforeBuildCommand) e o comando
// `cargo tauri dev`. Não há plugin Vite separado no escopo @tauri-apps.
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  resolve: {
    alias: {
      '@core': path.resolve(__dirname, './src/core'),
      '@shared': path.resolve(__dirname, './src/shared'),
      '@modules': path.resolve(__dirname, './src/modules'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // Proxy para o servidor WebSocket/HTTP local embarcado no backend Rust (etapas futuras).
      '/api': {
        target: 'http://127.0.0.1:42112',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
});

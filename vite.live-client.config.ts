/* ============================================================================
   DungeonMaster — Configuração Vite para Live Client (Passo 35/50)
   Bundle estático autônomo servido pelo servidor Axum embutido via rust-embed.
   Este bundle NÃO depende de @tauri-apps/api — roda em qualquer navegador.
   ============================================================================ */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  root: path.resolve(__dirname, 'src/live-client'),
  base: '/',
  build: {
    outDir: path.resolve(__dirname, 'dist-live'),
    emptyOutDir: true,
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'src/live-client/index.html'),
      },
    },
  },
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'src/shared'),
      '@core': path.resolve(__dirname, 'src/core'),
      '@modules': path.resolve(__dirname, 'src/modules'),
    },
  },
  server: {
    port: 5174,
    strictPort: true,
  },
});

/* ============================================================================
   DungeonMaster — Live Client Main (Passo 35/50)
   Ponto de entrada da aplicação web dos jogadores.
   Não depende de @tauri-apps/api — roda em qualquer navegador.
   ============================================================================ */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

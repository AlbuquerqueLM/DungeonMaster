/* ============================================================================
   DungeonMaster — LiveBroadcastBannerStage (Passo 37/50)
   Renderizador de anúncio centralizado (letreiro) para a Visão do Espectador
   e navegadores dos jogadores. Renderiza texto no centro da tela com aparência
   de carta/letreiro gráfico estilizado, bordas ornamentadas, fundo escuro
   translúcido e animação suave de entrada/saída.
   ============================================================================ */

import { useEffect, useState } from 'react';
import type { ActiveScreenAnnouncement } from '../types';

interface LiveBroadcastBannerStageProps {
  announcement: ActiveScreenAnnouncement | null;
  onRemove: () => void;
}

const STYLE_CLASSES: Record<string, string> = {
  ARCANE_SCROLL: 'banner-arcane-scroll',
  COMBAT_ALERT: 'banner-combat-alert',
  NARRATIVE_QUOTE: 'banner-narrative-quote',
  SYSTEM_NOTICE: 'banner-system-notice',
};

export function LiveBroadcastBannerStage({
  announcement,
  onRemove,
}: LiveBroadcastBannerStageProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!announcement) {
      setIsVisible(false);
      return;
    }
    setIsVisible(true);
  }, [announcement]);

  if (!announcement || !isVisible) return null;

  const styleClass = STYLE_CLASSES[announcement.banner_style] || STYLE_CLASSES.ARCANE_SCROLL;

  return (
    <div className="pointer-events-none fixed inset-0 z-[200] flex flex-col items-center justify-center">
      {/* Fundo escuro translúcido */}
      <div className="pointer-events-auto fixed inset-0 z-0 bg-black/60 backdrop-blur-sm" />

      {/* Conteúdo do letreiro */}
      <div
        className={[
          'pointer-events-auto relative z-10 flex flex-col items-center justify-center',
          'max-w-[80vw] px-6 py-8',
          'overflow-hidden rounded-3xl border-2 shadow-2xl',
          'animate-banner-fade-in',
          styleClass,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div className="relative flex flex-col items-center justify-center">
          {/* Borda ornamental superior */}
          <div className="absolute -top-1 left-1/2 h-px w-[120px] -translate-x-1/2" />

          {/* Texto do anúncio (tipografia display) */}
          <h2 className="text-dm-primary text-center font-display text-3xl font-bold leading-tight tracking-wider drop-shadow-lg md:text-5xl">
            {announcement.message_text}
          </h2>

          {/* Borda ornamental inferior */}
          <div className="absolute -bottom-1 left-1/2 h-px w-[120px] -translate-x-1/2" />
        </div>

        {/* Botão remover (apenas para o narrador/operador) */}
        <div className="pointer-events-auto mt-8 flex items-center gap-2">
          <button
            onClick={onRemove}
            className="inline-flex items-center justify-center rounded-md border border-[#33415a] px-4 py-2 text-xs text-dm-accent-crimson transition-colors hover:bg-[#33415a]/50"
          >
            ✕ Remover Anúncio
          </button>
        </div>
      </div>

      <style>{`
        @keyframes bannerFadeIn {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-banner-fade-in {
          animation: bannerFadeIn 500ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
        }
        .banner-arcane-scroll {
          border-color: #d4af37;
          background: linear-gradient(135deg, #1a1a1a 0%, #2a241e 100%);
        }
        .banner-arcane-scroll::before {
          content: '';
          position: absolute;
          inset: 0;
          border: 2px solid rgba(212, 175, 55, 0.3);
          border-radius: 3xl;
          pointer-events: none;
        }
        .banner-arcane-scroll h2 {
          color: #f5f5dc;
          text-shadow: 0 0 20px rgba(212, 175, 55, 0.4);
        }
        .banner-combat-alert {
          border-color: #dc2626;
          background: linear-gradient(135deg, #1a0a0a 0%, #2d1b1b 100%);
        }
        .banner-combat-alert::before {
          content: '';
          position: absolute;
          inset: 0;
          border: 2px solid rgba(220, 38, 38, 0.3);
          border-radius: 3xl;
          pointer-events: none;
        }
        .banner-combat-alert h2 {
          color: #fecaca;
          text-shadow: 0 0 20px rgba(220, 38, 38, 0.5);
        }
        .banner-narrative-quote {
          border-color: #7c3aed;
          background: linear-gradient(135deg, #1a0a1a 0%, #2d1b2d 100%);
        }
        .banner-narrative-quote::before {
          content: '';
          position: absolute;
          inset: 0;
          border: 2px solid rgba(124, 58, 237, 0.3);
          border-radius: 3xl;
          pointer-events: none;
        }
        .banner-narrative-quote h2 {
          color: #e9d5ff;
          text-shadow: 0 0 20px rgba(124, 58, 237, 0.4);
          font-style: italic;
        }
        .banner-system-notice {
          border-color: #06b6d4;
          background: linear-gradient(135deg, #0a1a1a 0%, #1b2d2d 100%);
        }
        .banner-system-notice::before {
          content: '';
          position: absolute;
          inset: 0;
          border: 2px solid rgba(6, 182, 212, 0.3);
          border-radius: 3xl;
          pointer-events: none;
        }
        .banner-system-notice h2 {
          color: #ccfbf1;
          text-shadow: 0 0 20px rgba(6, 182, 212, 0.4);
        }
      `}</style>
    </div>
  );
}

export default LiveBroadcastBannerStage;

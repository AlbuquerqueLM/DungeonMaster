/* ============================================================================
   DungeonMaster — LiveMediaOverlayStage (Passo 36/50)
   Renderizador cinematográfico de overlay de imagem para a Visão do
   Espectador (janela secundária) e navegadores conectados na Live.
   Suporta transições aceleradas por GPU: FADE, DRAMATIC_ZOOM, SLIDE_UP,
   PARCHMENT_UNROLL e corte seco (NONE).
   ============================================================================ */

import { useEffect, useRef, useState } from 'react';
import { Button } from '@shared/components/ui/Button';
import type { ActiveImageOverlay, LiveImageTransitionType } from '../types';

interface LiveMediaOverlayStageProps {
  overlay: ActiveImageOverlay | null;
  onRemove: () => void;
}

const TRANSITION_CLASSES: Record<LiveImageTransitionType, string> = {
  NONE: 'animate-none',
  FADE: 'animate-fade-in',
  DRAMATIC_ZOOM: 'animate-dramatic-zoom',
  SLIDE_UP: 'animate-slide-up',
  PARCHMENT_UNROLL: 'animate-parchment-unroll',
};

export function LiveMediaOverlayStage({ overlay, onRemove }: LiveMediaOverlayStageProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!overlay) {
      setIsVisible(false);
      setCountdown(null);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    setIsVisible(true);

    if (overlay.config.display_mode === 'TIMED' && overlay.config.duration_seconds) {
      let remaining = overlay.config.duration_seconds;
      setCountdown(remaining);
      intervalRef.current = setInterval(() => {
        remaining -= 1;
        setCountdown(remaining);
        if (remaining <= 0) {
          clearInterval(intervalRef.current!);
          intervalRef.current = null;
          setCountdown(null);
          onRemove();
        }
      }, 1000);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [overlay, onRemove]);

  if (!overlay || !isVisible) return null;

  const transitionClass = TRANSITION_CLASSES[overlay.config.transition_type];
  const hasBackdrop = overlay.config.backdrop_opacity > 0;
  const isTimed = overlay.config.display_mode === 'TIMED';

  return (
    <div
      ref={overlayRef}
      className="pointer-events-none fixed inset-0 z-[100] flex flex-col items-center justify-center"
    >
      {hasBackdrop && (
        <div
          className={`fixed inset-0 z-0 bg-black/${Math.round(
            overlay.config.backdrop_opacity * 100
          )} pointer-events-auto backdrop-blur-sm`}
        />
      )}

      <div
        className={[
          'pointer-events-auto relative z-10 flex flex-col items-center justify-center',
          'max-h-[82vh] max-w-[88vw] p-4',
          'rounded-2xl border border-dm-border-subtle bg-dm-bg-interactive shadow-2xl',
          'overflow-hidden',
          transitionClass,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <img
          src={overlay.media_path}
          alt={overlay.config.title_caption ?? 'Imagem projetada'}
          className="mx-auto block max-h-[60vh] max-w-full object-contain"
          loading="eager"
        />

        {overlay.config.title_caption && (
          <div className="mt-3 px-4 py-2 text-center">
            <span className="text-dm-secondary inline-block rounded border border-[#2d2d3a] px-2 py-1 text-[10px]">
              {overlay.config.title_caption}
            </span>
          </div>
        )}

        {isTimed && countdown !== null && overlay.config.duration_seconds && (
          <div className="mt-3 h-1 w-full overflow-hidden rounded bg-dm-bg-void">
            <div
              className="linear h-full bg-dm-accent-gold transition-all duration-1000"
              style={{
                width: `${Math.max(0, (countdown / overlay.config.duration_seconds) * 100)}%`,
              }}
            />
          </div>
        )}

        <div className="pointer-events-auto mt-4 flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onRemove} leftIcon="✕">
            Remover Projeção
          </Button>
          {isTimed && countdown !== null && (
            <span className="text-[10px] text-dm-muted">{countdown}s</span>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.98); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes dramaticZoom {
          from { opacity: 0; transform: scale(0.88); filter: brightness(0.7); }
          to { opacity: 1; transform: scale(1); filter: brightness(1); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes parchmentUnroll {
          from { clip-path: inset(88% 0 88% 0); opacity: 0; }
          to { clip-path: inset(0 0 0 0); opacity: 1; }
        }
        .animate-fade-in { animation: fadeIn 600ms ease-out both; }
        .animate-dramatic-zoom { animation: dramaticZoom 700ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
        .animate-slide-up { animation: slideUp 500ms ease-out both; }
        .animate-parchment-unroll { animation: parchmentUnroll 800ms ease-out both; }
        .animate-none { opacity: 1; }
      `}</style>
    </div>
  );
}

export default LiveMediaOverlayStage;

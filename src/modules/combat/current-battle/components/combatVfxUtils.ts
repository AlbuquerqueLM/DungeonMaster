/* ============================================================================
   DungeonMaster — CombatVfxUtils (Passo 28/50)
   Funções utilitárias para animações de combate no tabuleiro tático.
   ============================================================================ */

import * as PIXI from 'pixi.js';

/**
 * Anima um "shake" no token: tremor rápido horizontal por 250ms.
 * Retorna uma função de limpeza para cancelar a animação.
 */
export function createTokenShakeAnimation(
  element: HTMLElement,
  durationMs: number = 250
): () => void {
  const startTime = Date.now();
  const originalTransform = element.style.transform;

  const animate = () => {
    const elapsed = Date.now() - startTime;
    if (elapsed >= durationMs) {
      element.style.transform = originalTransform;
      return;
    }

    const progress = elapsed / durationMs;
    const shakeX = Math.sin(progress * Math.PI * 10) * (1 - progress) * 4;
    element.style.transform = `translateX(${shakeX}px)`;

    requestAnimationFrame(animate);
  };

  requestAnimationFrame(animate);
  return () => {
    element.style.transform = originalTransform;
  };
}

/**
 * Aplica um "tint flash" vermelho no token por 150ms.
 */
export function createTokenTintFlash(element: HTMLElement, durationMs: number = 150): () => void {
  const originalFilter = element.style.filter;
  element.style.filter = 'drop-shadow(0 0 8px #dc2626)';

  const timeout = setTimeout(() => {
    element.style.filter = originalFilter;
  }, durationMs);

  return () => clearTimeout(timeout);
}

/**
 * Cria um anel expansivo de cura no token.
 */
export function createHealingPulse(container: PIXI.Container, x: number, y: number): () => void {
  const ring = new PIXI.Graphics();
  ring.lineStyle(3, 0x10b981, 0.8);
  ring.drawCircle(0, 0, 4);
  ring.x = x;
  ring.y = y;
  container.addChild(ring);

  let progress = 0;
  const animate = () => {
    progress += 0.05;
    if (progress > 1) {
      container.removeChild(ring);
      return;
    }
    ring.alpha = 1 - progress;
    ring.lineStyle(3 * (1 + progress), 0x10b981, (1 - progress) * 0.8);
    ring.clear();
    ring.drawCircle(0, 0, 4 + progress * 20);
    requestAnimationFrame(animate);
  };

  requestAnimationFrame(animate);

  return () => {
    if (ring.parent) container.removeChild(ring);
  };
}

/**
 * Mapeia coordenadas de célula do grid para coordenadas de tela.
 */
export function gridToScreen(
  gridX: number,
  gridY: number,
  cellSize: number,
  offsetX: number,
  offsetY: number
): { x: number; y: number } {
  return {
    x: gridX * cellSize + offsetX + cellSize / 2,
    y: gridY * cellSize + offsetY + cellSize / 2,
  };
}

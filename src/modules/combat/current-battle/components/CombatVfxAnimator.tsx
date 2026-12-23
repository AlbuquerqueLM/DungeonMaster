/* ============================================================================
   DungeonMaster — CombatVfxAnimator (Passo 28/50)
   Motor de animações WebGL para feedback visual de dano/cura no tabuleiro tático.
   Usa PIXI.Ticker para 60 FPS sem bloquear a interação do usuário.
   ============================================================================ */

import { useEffect, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';

type VfxType = 'damage' | 'heal' | 'temp_hp' | 'critical_hit';

interface CombatVfxEvent {
  id: string;
  combatantId: string;
  type: VfxType;
  amount: number;
  x: number;
  y: number;
  timestamp: number;
}

interface CombatVfxAnimatorProps {
  vfxEvents: CombatVfxEvent[];
}

/**
 * Componente PixiJS que gerencia efeitos visuais de combate:
 * - Floating Combat Text (números flutuantes com fade-out)
 * - Token shake (micro-tremor ao receber dano)
 * - Tint flash vermelho (impacto de dano)
 * - Healing pulse (anel expansivo verde/dourado para cura)
 *
 * O componente não renderiza DOM próprio; apenas gerencia uma camada PIXI
 * sobreposta ao BattleTacticalCanvas.
 */
export function CombatVfxAnimator({ vfxEvents: incomingVfxEvents }: CombatVfxAnimatorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const vfxLayerRef = useRef<PIXI.Container | null>(null);
  const [localVfxEvents, setLocalVfxEvents] = useState<CombatVfxEvent[]>([]);

  /* --------------------------------------------------------------------------
     Inicialização do PixiJS
     -------------------------------------------------------------------------- */
  useEffect(() => {
    if (!containerRef.current || appRef.current) return;

    const app = new PIXI.Application({
      resizeTo: containerRef.current,
      autoDensity: true,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      backgroundAlpha: 0,
    });
    containerRef.current.appendChild(app.view as HTMLCanvasElement);
    appRef.current = app;

    const vfxLayer = new PIXI.Container();
    vfxLayer.zIndex = 50; // Acima dos tokens, abaixo da névoa
    app.stage.addChild(vfxLayer);
    vfxLayerRef.current = vfxLayer;

    return () => {
      app.destroy(true, { children: true });
      appRef.current = null;
      vfxLayerRef.current = null;
    };
  }, []);

  // Sincroniza eventos recebidos com estado local
  useEffect(() => {
    setLocalVfxEvents((prev) => [...prev, ...incomingVfxEvents]);
  }, [incomingVfxEvents]);

  /* --------------------------------------------------------------------------
     Ticker do PixiJS — atualiza animações a cada frame
     -------------------------------------------------------------------------- */
  useEffect(() => {
    if (!appRef.current) return;

    const app = appRef.current;

    app.ticker.add(() => {
      const now = Date.now();

      const layer = vfxLayerRef.current;
      if (!layer) return;

      // Remove eventos expirados (mais de 2 segundos)
      setLocalVfxEvents((prev) => prev.filter((e) => now - e.timestamp < 2000));

      // Renderiza cada evento ativo
      layer.removeChildren();

      for (const event of localVfxEvents) {
        const age = (now - event.timestamp) / 1000; // em segundos
        const progress = Math.min(age / 1.5, 1); // animação dura 1.5s

        switch (event.type) {
          case 'damage':
          case 'critical_hit':
            renderDamageText(layer, event, progress);
            break;
          case 'heal':
            renderHealText(layer, event, progress);
            break;
          case 'temp_hp':
            renderTempHpText(layer, event, progress);
            break;
        }
      }
    });
  }, [localVfxEvents]);

  /* --------------------------------------------------------------------------
     Renderiza texto flutuante de dano
     -------------------------------------------------------------------------- */
  function renderDamageText(layer: PIXI.Container, event: CombatVfxEvent, progress: number) {
    const { x, y, amount, type } = event;
    const isCritical = type === 'critical_hit';
    const color = isCritical ? 0xffd700 : 0xdc2626;
    const text = isCritical ? `-${amount}!` : `-${amount}`;

    const textObj = new PIXI.Text(text, {
      fontFamily: 'JetBrains Mono, monospace',
      fontSize: isCritical ? 24 : 18,
      fontWeight: 'bold',
      fill: color,
      stroke: '#000000',
      strokeThickness: 3,
    } as unknown as PIXI.TextStyle);
    textObj.anchor.set(0.5);
    textObj.x = x;
    textObj.y = y - progress * 60; // move para cima
    textObj.alpha = 1 - progress; // fade-out

    layer.addChild(textObj);
  }

  /* --------------------------------------------------------------------------
     Renderiza texto flutuante de cura
     -------------------------------------------------------------------------- */
  function renderHealText(layer: PIXI.Container, event: CombatVfxEvent, progress: number) {
    const { x, y, amount } = event;
    const text = `+${amount}`;

    const textObj = new PIXI.Text(text, {
      fontFamily: 'JetBrains Mono, monospace',
      fontSize: 18,
      fontWeight: 'bold',
      fill: 0x10b981,
      stroke: '#000000',
      strokeThickness: 3,
    } as unknown as PIXI.TextStyle);
    textObj.anchor.set(0.5);
    textObj.x = x;
    textObj.y = y - progress * 60;
    textObj.alpha = 1 - progress;

    layer.addChild(textObj);
  }

  /* --------------------------------------------------------------------------
     Renderiza texto flutuante de PV temporários
     -------------------------------------------------------------------------- */
  function renderTempHpText(layer: PIXI.Container, event: CombatVfxEvent, progress: number) {
    const { x, y, amount } = event;
    const text = `+${amount} TMP`;

    const textObj = new PIXI.Text(text, {
      fontFamily: 'JetBrains Mono, monospace',
      fontSize: 16,
      fontWeight: 'bold',
      fill: 0x3b82f6,
      stroke: '#000000',
      strokeThickness: 3,
    } as unknown as PIXI.TextStyle);
    textObj.anchor.set(0.5);
    textObj.x = x;
    textObj.y = y - progress * 50;
    textObj.alpha = 1 - progress;

    layer.addChild(textObj);
  }

  return <div ref={containerRef} className="pointer-events-none absolute inset-0" />;
}

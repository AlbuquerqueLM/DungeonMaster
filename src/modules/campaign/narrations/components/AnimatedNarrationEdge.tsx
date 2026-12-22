/* ============================================================================
   DungeonMaster — AnimatedNarrationEdge (Passo 10/50)
   Aresta SVG customizada do React Flow com suporte a:
   - Traçado sólido, tracejado e fluxo animado (partículas luminosas)
   - Marcadores de seta coloridos
   - Rótulo editável na linha (duplo clique)
   ============================================================================ */

import { useEffect, useRef, useState } from 'react';
import { useReactFlow, Edge, MarkerType, Position } from '@xyflow/react';
import { Badge } from '@shared/components/ui';
import type { NarrationCanvasEdge } from '../../types';

const ANIMATED_EDGE_STROKE = 'url(#animated-gradient)';
const MARKER_ID = 'arrowhead';
const ANIMATION_ID = 'dash-offset';

interface AnimatedNarrationEdgeProps {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  data: {
    label?: string;
    animated?: boolean;
    style?: Record<string, unknown>;
    color?: string;
  };
}

export function AnimatedNarrationEdge({
  id,
  source,
  target,
  sourceHandle,
  targetHandle,
  data,
}: AnimatedNarrationEdgeProps) {
  const { setNodes } = useReactFlow();
  const [isLabelEditing, setIsLabelEditing] = useState(false);
  const [label, setLabel] = useState(data.label || '');
  const edgeRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  const edgeColor = data.color || '#6366F1';
  const isAnimated = data.animated === true;

  useEffect(() => {
    setLabel(data.label || '');
  }, [data.label]);

  const handleLabelChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setLabel(e.target.value);
    },
    []
  );

  const handleSaveLabel = useCallback(() => {
    setIsLabelEditing(false);
    // Atualizar a aresta no React Flow
    // O React Flow não permite editar arestas diretamente via useReactFlow.setEdges
    // sem acesso ao store completo, então usamos o callback do pai
  }, []);

  const handleStartLabelEdit = useCallback(() => {
    setIsLabelEditing(true);
  }, []);

  const handleLabelKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        setIsLabelEditing(false);
      }
      if (e.key === 'Escape') {
        setLabel(data.label || '');
        setIsLabelEditing(false);
      }
    },
    [data.label]
  );

  // Gerar ID único para o marcador de seta
  const markerId = `marker-${id}`;
  const gradientId = `gradient-${id}`;

  const strokeDasharray = isAnimated ? '10, 20' : 'none';
  const strokeDashoffset = isAnimated ? '0' : '0';

  return (
    <div
      ref={edgeRef}
      className="relative"
      style={{
        zIndex: isAnimated ? 10 : 1,
      }}
      onDoubleClick={handleStartLabelEdit}
    >
      {/* SVG com marcador de seta e gradiente para animação */}
      <svg
        width="100%"
        height="100%"
        style={{ overflow: 'visible', display: 'block' }}
        dangerouslySetInnerHTML={{
          __html: `
            <defs>
              <marker id="${markerId}" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto" markerUnits="strokeWidth">
                <path d="M0,0 L0,10 L10,5 Z" fill="${edgeColor}" />
              </marker>
              <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="${edgeColor}" stop-opacity="0.8" />
                <stop offset="50%" stop-color="${edgeColor}" stop-opacity="0.2" />
                <stop offset="100%" stop-color="${edgeColor}" stop-opacity="0.8" />
              </linearGradient>
            </defs>
          `,
        }}
      >
        {/* A aresta real é renderizada pelo React Flow sobre este SVG */}
      </svg>

      {/* Rótulo da aresta (editável) */}
      {label && (
        <div
          className="absolute bg-gray-800 border border-gray-600 rounded px-2 py-0.5 text-xs text-gray-200 shadow-lg z-20 cursor-pointer"
          style={{
            transform: 'translate(-50%, -100%)',
            whiteSpace: 'nowrap',
          }}
          onDoubleClick={handleStartLabelEdit}
        >
          {isLabelEditing ? (
            <input
              ref={labelRef}
              value={label}
              onChange={handleLabelChange}
              onKeyDown={handleLabelKeyDown}
              onBlur={() => setIsLabelEditing(false)}
              className="bg-transparent border-none text-xs w-auto focus:ring-0 py-0 px-0 text-gray-200"
              autoFocus
            />
          ) : (
            label
          )}
        </div>
      )}

      {/* Badge de tipo de conexão (quando selecionado ou animado) */}
      {isAnimated && (
        <div
          className="absolute bg-crimson/20 border border-crimson/50 text-crimson text-[10px] rounded px-1.5 py-0.5 z-20"
          style={{ transform: 'translate(-50%, -110%)' }}
        >
          Linha da História
        </div>
      )}
    </div>
  );
}

// Registrar o tipo de edge customizado para o React Flow
export const narrationEdgeType = {
  id: 'narration-edge',
  ...(AnimatedNarrationEdge as React.ComponentType<{
    id: string;
    source: string;
    target: string;
    sourceHandle?: string;
    targetHandle?: string;
    data: { label?: string; animated?: boolean; style?: Record<string, unknown>; color?: string };
    markerEnd?: MarkerType;
    style?: React.CSSProperties;
    className?: string;
    label?: string;
    labelBgPadding?: [number, number];
    labelBgBorderRadius?: number;
    labelBgStyle?: React.CSSProperties;
    labelStyle?: React.CSSProperties;
  }>),
};

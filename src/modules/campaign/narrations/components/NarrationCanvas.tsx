/* ============================================================================
   DungeonMaster — NarrationCanvas (Passo 10/50)
   Wrapper do React Flow para o canvas infinito de narração.
   Gerencia nós, arestas, viewport, seleção, redimensionamento e integração
   com o Zustand store e IPC de persistência.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Node,
  Edge,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { RpgIcon } from '@shared/components/icons';
import { Button } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import { useNarrationStore } from '../store';
import {
  NarrationTextCard,
  narrationEdgeType,
  AnimatedNarrationEdge,
} from './';
import type {
  NarrationCanvasNode,
  NarrationCanvasEdge,
} from '../types';

const INITIAL_NODES: NarrationCanvasNode[] = [];
const INITIAL_EDGES: NarrationCanvasEdge[] = [];

interface NarrationCanvasProps {
  canvasId: string;
  onSave: (state: { viewport: string; nodes: string; edges: string }) => void;
  onNodeDelete: (id: string) => void;
  onNodeUpdate: (id: string, updates: Partial<NarrationCanvasNode>) => void;
  onEdgeDelete: (id: string) => void;
  onNodeSelect: (id: string) => void;
  onCanvasResize: (width: number, height: number) => void;
}

export function NarrationCanvas({
  canvasId,
  onSave,
  onNodeDelete,
  onNodeUpdate,
  onEdgeDelete,
  onNodeSelect,
  onCanvasResize,
}: NarrationCanvasProps) {
  const { nodes, edges, viewport, setNodes, setEdges, setViewport, selectedNodeIds, setSelectedNodeIds } = useNarrationStore();
  const [nodesInternal, setNodesInternal, onNodesChange] = useNodesState([]);
  const [edgesInternal, setEdgesInternal, onEdgesChange] = useEdgesState([]);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [resizeObserver, setResizeObserver] = useState<ResizeObserver | null>(null);

  // Sincronizar store com React Flow
  useEffect(() => {
    setNodesInternal(nodes);
    setEdgesInternal(edges);
  }, [nodes, edges, setNodesInternal, setEdgesInternal]);

  useEffect(() => {
    setViewport(viewport);
  }, [viewport, setViewport]);

  // Redimensionar observador para detectar mudanças no tamanho do canvas
  useEffect(() => {
    if (canvasRef.current) {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          onCanvasResize(width, height);
        }
      });
      ro.observe(canvasRef.current);
      setResizeObserver(ro);
    }
    return () => {
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [canvasRef, resizeObserver, onCanvasResize]);

  const handleOnConnect = useCallback(
    (params: Connection) => {
      const newEdge: NarrationCanvasEdge = {
        id: `edge-${Date.now()}`,
        source: params.source,
        target: params.target,
        sourceHandle: params.sourceHandle,
        targetHandle: params.targetHandle,
        animated: false,
      };
      // Adicionar ao store
      const { addEdge } = useNarrationStore.getState();
      addEdge(newEdge);
      setEdgesInternal((eds) => addEdge({ ...params, id: newEdge.id }) as any);
    },
    [setEdgesInternal]
  );

  const handleOnNodesChange = useCallback(
    (changes: any[]) => {
      onNodesChange(changes);
      // Atualizar posições no store
      changes.forEach((change) => {
        if (change.type === 'position' && change.id) {
          const { x, y } = change.position;
          const { updateNode } = useNarrationStore.getState();
          updateNode(change.id, { position: { x, y } });
        }
        if (change.type === 'select' && change.id) {
          const { setSelectedNodeIds } = useNarrationStore.getState();
          setSelectedNodeIds(
            changes.filter((c) => c.type === 'select').map((c) => c.id)
          );
        }
        if (change.type === 'dimensions' && change.id) {
          const { width, height } = change.dimensions;
          const { updateNode } = useNarrationStore.getState();
          updateNode(change.id, { width, height });
          onNodeUpdate(change.id, { width, height });
        }
      });
    },
    [onNodesChange, onNodeUpdate]
  );

  const handleOnEdgesChange = useCallback(
    (changes: any[]) => {
      onEdgesChange(changes);
      changes.forEach((change) => {
        if (change.type === 'remove' && change.id) {
          onEdgeDelete(change.id);
        }
      });
    },
    [onEdgesChange, onEdgeDelete]
  ];

  const handleOnViewportChange = useCallback(
    (newViewport: { x: number; y: number; zoom: number }) => {
      setViewport(newViewport);
    },
    [setViewport]
  );

  const handleOnPaneClick = useCallback(() => {
    const { setSelectedNodeIds } = useNarrationStore.getState();
    setSelectedNodeIds([]);
  }, [setSelectedNodeIds]);

  const handleOnInit = useCallback(() => {
    // Carregar do canvas atual se disponível
  }, []);

  // Nós customizados
  const nodeTypes = {
    text_card: NarrationTextCard,
    group_frame: NarrationGroupFrame as React.ComponentType<any>,
  };

  // Arestas customizadas
  const edgeTypes = {
    'narration-edge': narrationEdgeType,
  };

  return (
    <div
      ref={canvasRef}
      className="relative w-full h-full dm-bg-obsidian overflow-hidden"
    >
      <ReactFlow
        nodes={nodesInternal}
        edges={edgesInternal}
        onNodesChange={handleOnNodesChange}
        onEdgesChange={handleOnEdgesChange}
        onConnect={handleOnConnect}
        onViewportChange={handleOnViewportChange}
        onPaneClick={handleOnPaneClick}
        onInit={handleOnInit}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        nodeTypes={nodeTypes}
        defaultNodeTypes={nodeTypes as any}
        defaultEdgeTypes={edgeTypes as any}
        fitViewOnInit={false}
        snapToGrid={true}
        snapToGridSnapping={[16, 16]}
        minZoom={0.1}
        maxZoom={3.0}
        panOnScroll={false}
        panOnDrag={true}
        selectionOnDrag={true}
        multiSelectionKey="Shift"
        deletableKeys={['Backspace', 'Delete']}
        nodeDeletable={true}
        edgeDeletable={true}
        nodeDraggable={true}
        connectable={true}
        connectionMode="loose"
        markerEnd={MarkerType.ArrowClosed}
        markerStart={MarkerType.Arrow}
        className="dm-bg-obsidian w-full h-full"
        style={{ width: '100%', height: '100%' }}
      >
        <Background
          variant="dots"
          gap={16}
          size={2}
          opacity={0.15}
          color="#4B5563"
        />
        <Controls position="top-right" />
      </ReactFlow>
    </div>
  );
}

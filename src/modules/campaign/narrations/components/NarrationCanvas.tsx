/* ============================================================================
   DungeonMaster — NarrationCanvas (Passo 10/50)
   Wrapper do React Flow para o canvas infinito de narração.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState, ComponentProps } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Connection,
  NodeChangeset,
  EdgeChangeset,
  NodeTypes,
  EdgeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useNarrationStore } from '../store';
import { NarrationTextCard } from './NarrationTextCard';
import { NarrationGroupFrame } from './NarrationGroupFrame';
import { NarrationEntityEmbedNode } from './NarrationEntityEmbedNode';
import { AnimatedNarrationEdge } from './AnimatedNarrationEdge';
import type { NarrationCanvasNode, NarrationCanvasEdge } from '../types';

type BackgroundVariant = NonNullable<ComponentProps<typeof Background>['variant']>;
const DOTS_VARIANT: BackgroundVariant = 'dots' as unknown as BackgroundVariant;

interface NarrationCanvasProps {
  _onNodeUpdate: (id: string, updates: Partial<NarrationCanvasNode>) => void;
  _onEdgeDelete: (id: string) => void;
  _onCanvasResize: (width: number, height: number) => void;
}

export function NarrationCanvas({
  _onNodeUpdate,
  _onEdgeDelete,
  _onCanvasResize,
}: NarrationCanvasProps) {
  const { nodes, edges, viewport, setViewport } = useNarrationStore();
  const [nodesInternal, setNodesInternal, onNodesChange] = useNodesState(
    nodes as NarrationCanvasNode[]
  );
  const [edgesInternal, setEdgesInternal, onEdgesChange] = useEdgesState(
    edges as NarrationCanvasEdge[]
  );
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [resizeObserver, setResizeObserver] = useState<ResizeObserver | null>(null);

  useEffect(() => {
    setNodesInternal(nodes as NarrationCanvasNode[]);
    setEdgesInternal(edges as NarrationCanvasEdge[]);
  }, [nodes, edges, setNodesInternal, setEdgesInternal]);

  useEffect(() => {
    setViewport(viewport);
  }, [viewport, setViewport]);

  useEffect(() => {
    if (canvasRef.current) {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          _onCanvasResize(width, height);
        }
      });
      ro.observe(canvasRef.current);
      setResizeObserver(ro);
    }
    return () => {
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [canvasRef, resizeObserver, _onCanvasResize]);

  const handleOnConnect = useCallback(
    (params: Connection) => {
      const newEdge: NarrationCanvasEdge = {
        id: `edge-${Date.now()}`,
        source: params.source as string,
        target: params.target as string,
        sourceHandle: (params.sourceHandle as string) || '',
        targetHandle: (params.targetHandle as string) || '',
        animated: false,
      };
      const { addEdge: storeAddEdge } = useNarrationStore.getState();
      storeAddEdge(newEdge);
      setEdgesInternal((eds: NarrationCanvasEdge[]) => {
        const edgeResult = { ...params, id: newEdge.id } as NarrationCanvasEdge;
        return [...eds, edgeResult];
      });
    },
    [setEdgesInternal]
  );

  type NodeChangeShape = {
    type: string;
    id?: string;
    position?: { x: number; y: number };
    dimensions?: { width: number; height: number };
  };

  const handleOnNodesChange = useCallback(
    (changes: NodeChangeset<NarrationCanvasNode>) => {
      onNodesChange(changes);
      const changeList = changes as unknown as NodeChangeShape[];
      changeList.forEach((change) => {
        if (change.type === 'position' && change.id) {
          const { updateNode } = useNarrationStore.getState();
          updateNode(change.id, { position: change.position! });
        }
        if (change.type === 'select' && change.id) {
          const { setSelectedNodeIds: storeSetSelected } = useNarrationStore.getState();
          storeSetSelected(changeList.filter((c) => c.type === 'select').map((c) => c.id!));
        }
        if (change.type === 'dimensions' && change.id && change.dimensions) {
          const { updateNode } = useNarrationStore.getState();
          const { width, height } = change.dimensions;
          updateNode(change.id, { width, height });
          _onNodeUpdate(change.id, { width, height });
        }
      });
    },
    [onNodesChange, _onNodeUpdate]
  );

  const handleOnEdgesChange = useCallback(
    (changes: EdgeChangeset<NarrationCanvasEdge>) => {
      onEdgesChange(changes);
      const changeList = changes as unknown as Array<{
        type: string;
        id?: string;
      }>;
      changeList.forEach((change) => {
        if (change.type === 'remove' && change.id) {
          _onEdgeDelete(change.id);
        }
      });
    },
    [onEdgesChange, _onEdgeDelete]
  );

  const handleOnViewportChange = useCallback(
    (newViewport: { x: number; y: number; zoom: number }) => {
      setViewport(newViewport);
    },
    [setViewport]
  );

  const handleOnPaneClick = useCallback(() => {
    const { setSelectedNodeIds: storeSetSelected } = useNarrationStore.getState();
    storeSetSelected([]);
  }, []);

  const nodeTypes: Record<string, React.ComponentType> = {
    text_card: NarrationTextCard as React.ComponentType,
    group_frame: NarrationGroupFrame as React.ComponentType,
    entity_embed: NarrationEntityEmbedNode as React.ComponentType,
  };

  const edgeTypes: Record<string, React.ComponentType> = {
    'narration-edge': AnimatedNarrationEdge as React.ComponentType,
  };

  return (
    <div ref={canvasRef} className="dm-bg-obsidian relative h-full w-full overflow-hidden">
      <ReactFlow
        nodes={nodesInternal}
        edges={edgesInternal}
        onNodesChange={(changes) => handleOnNodesChange(changes)}
        onEdgesChange={(changes) => handleOnEdgesChange(changes)}
        onConnect={handleOnConnect}
        onViewportChange={handleOnViewportChange}
        onPaneClick={handleOnPaneClick}
        nodeTypes={nodeTypes as unknown as NodeTypes}
        edgeTypes={edgeTypes as unknown as EdgeTypes}
        minZoom={0.1}
        maxZoom={3.0}
        panOnScroll={false}
        className="dm-bg-obsidian h-full w-full"
        style={{ width: '100%', height: '100%' }}
      >
        <Background variant={DOTS_VARIANT} gap={16} size={2} color="#4B5563" />
        <Controls position="top-right" />
      </ReactFlow>
    </div>
  );
}

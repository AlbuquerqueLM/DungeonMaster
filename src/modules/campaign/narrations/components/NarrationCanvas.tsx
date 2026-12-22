/* ============================================================================
   DungeonMaster — NarrationCanvas (Passo 10/50)
   Wrapper do React Flow para o canvas infinito de narração.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Connection,
  NodeChangeset,
  EdgeChangeset,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useNarrationStore } from '../store';
import { NarrationTextCard } from './NarrationTextCard';
import { NarrationGroupFrame } from './NarrationGroupFrame';
import { NarrationEntityEmbedNode } from './NarrationEntityEmbedNode';
import { AnimatedNarrationEdge } from './AnimatedNarrationEdge';
import type { NarrationCanvasNode, NarrationCanvasEdge } from '../types';

interface NarrationCanvasProps {
  _canvasId: string;
  _onSave: (state: { viewport: string; nodes: string; edges: string }) => void;
  _onNodeDelete: (id: string) => void;
  _onNodeUpdate: (id: string, updates: Partial<NarrationCanvasNode>) => void;
  _onEdgeDelete: (id: string) => void;
  _onNodeSelect: (id: string) => void;
  _onCanvasResize: (width: number, height: number) => void;
}

export function NarrationCanvas({
  _canvasId,
  _onSave,
  _onNodeDelete,
  _onNodeUpdate,
  _onEdgeDelete,
  _onNodeSelect,
  _onCanvasResize,
}: NarrationCanvasProps) {
  const { nodes, edges, viewport, setNodes, setEdges, setViewport } = useNarrationStore();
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

  const handleOnNodesChange = useCallback(
    (changes: NodeChangeset<NarrationCanvasNode>) => {
      onNodesChange(changes);
      (changes as unknown as any[]).forEach((change: any) => {
        if (change.type === 'position' && change.id) {
          const { updateNode } = useNarrationStore.getState();
          updateNode(change.id, { position: change.position });
        }
        if (change.type === 'select' && change.id) {
          const { setSelectedNodeIds: storeSetSelected } = useNarrationStore.getState();
          storeSetSelected(
            (changes as unknown as any[])
              .filter((c: any) => c.type === 'select')
              .map((c: any) => c.id)
          );
        }
        if (change.type === 'dimensions' && change.id) {
          const { updateNode } = useNarrationStore.getState();
          updateNode(change.id, {
            width: change.dimensions.width,
            height: change.dimensions.height,
          });
          _onNodeUpdate(change.id, {
            width: change.dimensions.width,
            height: change.dimensions.height,
          });
        }
      });
    },
    [onNodesChange, _onNodeUpdate]
  );

  const handleOnEdgesChange = useCallback(
    (changes: EdgeChangeset<NarrationCanvasEdge>) => {
      onEdgesChange(changes);
      (changes as unknown as any[]).forEach((change: any) => {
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
  }, [setViewport]);

  const nodeTypes = {
    text_card: NarrationTextCard as React.ComponentType<any>,
    group_frame: NarrationGroupFrame as React.ComponentType<any>,
    entity_embed: NarrationEntityEmbedNode as React.ComponentType<any>,
  };

  const edgeTypes = {
    'narration-edge': AnimatedNarrationEdge as any,
  };

  return (
    <div
      ref={canvasRef}
      className="relative w-full h-full dm-bg-obsidian overflow-hidden"
    >
      <ReactFlow
        nodes={nodesInternal}
        edges={edgesInternal}
        onNodesChange={(changes) => handleOnNodesChange(changes)}
        onEdgesChange={(changes) => handleOnEdgesChange(changes)}
        onConnect={handleOnConnect}
        onViewportChange={handleOnViewportChange}
        onPaneClick={handleOnPaneClick}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        minZoom={0.1}
        maxZoom={3.0}
        panOnScroll={false}
        className="dm-bg-obsidian w-full h-full"
        style={{ width: '100%', height: '100%' }}
      >
        <Background variant={"dots" as any} gap={16} size={2} color="#4B5563" />
        <Controls position="top-right" />
      </ReactFlow>
    </div>
  );
}

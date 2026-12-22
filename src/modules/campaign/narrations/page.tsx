/* ============================================================================
   DungeonMaster — Narration Canvas Page (Passo 10/50)
   Tela do canvas infinito de narração (estilo Obsidian Canvas).
   Permite estruturar enredos não-lineares, cenas, ganchos e árvores de
   decisão com total liberdade visual.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import {
  listNarrationCanvases,
  createNarrationCanvas,
  getNarrationCanvas,
  saveNarrationCanvasState,
  deleteNarrationCanvas,
  useNarrationStore,
  NarrationCanvasSummary,
  NarrationCardData,
} from '.';
import {
  FloatingToolbar,
  NarrationCanvas,
  NarrationMiniMap,
} from './components';
import { Card, CardHeader } from '@shared/components/ui';
import { Button } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import { EmptyState } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 3.0;
const SAVE_DEBOUNCE_MS = 1000;

export function NarrationCanvasPage() {
  const {
    activeCampaignId,
    campaigns,
    setActiveCampaign,
    setCampaigns,
  } = useCampaignStore();
  const {
    currentCanvas,
    nodes,
    edges,
    viewport,
    isLoading,
    isSaving,
    setCanvas,
    setNodes,
    setEdges,
    setViewport,
    loadFromCanvas,
    saveToState,
    clear,
  } = useNarrationStore();

  const [canvases, setCanvases] = useState<NarrationCanvasSummary[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newCanvasTitle, setNewCanvasTitle] = useState('');
  const [selectedCanvasId, setSelectedCanvasId] = useState<string | null>(null);
  const [saveTimeout, setSaveTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  // Carregar canvases da campanha ativa
  const loadCanvases = useCallback(async () => {
    if (!activeCampaignId) return;
    try {
      setLoading(true);
      const response = await listNarrationCanvases(activeCampaignId);
      setCanvases(response.canvases);
    } catch (err) {
      console.error('Erro ao carregar canvases:', err);
    } finally {
      setLoading(false);
    }
  }, [activeCampaignId, setLoading]);

  // Carregar um canvas específico
  const loadCanvas = useCallback(
    async (canvasId: string) => {
      try {
        setLoading(true);
        const response = await getNarrationCanvas(canvasId);
        setSelectedCanvasId(canvasId);
        loadFromCanvas(response.canvas);
        setCanvas(response.canvas);
      } catch (err) {
        console.error('Erro ao carregar canvas:', err);
      } finally {
        setLoading(false);
      }
    },
    [setLoading, loadFromCanvas, setCanvas]
  );

  // Criar novo canvas
  const handleCreateCanvas = useCallback(async () => {
    if (!activeCampaignId || !newCanvasTitle.trim()) return;
    setIsCreating(true);
    try {
      const response = await createNarrationCanvas({
        campaign_id: activeCampaignId,
        title: newCanvasTitle,
      });
      setCanvases((prev) => [...prev, response.canvas]);
      setNewCanvasTitle('');
      setIsCreating(false);
      await loadCanvas(response.canvas.id);
    } catch (err) {
      console.error('Erro ao criar canvas:', err);
      setIsCreating(false);
    }
  }, [activeCampaignId, newCanvasTitle, createNarrationCanvas, loadCanvas]);

  // Salvar estado do canvas (debounced)
  const handleSave = useCallback(
    async (state: { viewport: string; nodes: string; edges: string }) => {
      if (!currentCanvas?.id) return;
      try {
        await saveNarrationCanvasState({
          canvas_id: currentCanvas.id,
          viewport_json: state.viewport,
          nodes_json: state.nodes,
          edges_json: state.edges,
        });
      } catch (err) {
        console.error('Erro ao salvar canvas:', err);
      }
    },
    [currentCanvas?.id, saveNarrationCanvasState]
  );

  // Auto-save com debounce
  useEffect(() => {
    if (!currentCanvas?.id || !nodes.length && !edges.length) return;

    if (saveTimeout) clearTimeout(saveTimeout);
    const timer = setTimeout(() => {
      const state = saveToState();
      handleSave({
        viewport: state.viewport,
        nodes: state.nodes,
        edges: state.edges,
      });
    }, SAVE_DEBOUNCE_MS);
    setSaveTimeout(timer);

    return () => {
      if (saveTimeout) clearTimeout(saveTimeout);
    };
  }, [currentCanvas?.id, nodes, edges, viewport, saveTimeout, saveToState, handleSave]);

  // Excluir canvas
  const handleDeleteCanvas = useCallback(
    async (canvasId: string) => {
      if (
        !window.confirm(
          'Tem certeza que deseja excluir este canvas de narração? Esta ação não pode ser desfeita.'
        )
      ) {
        return;
      }
      try {
        await deleteNarrationCanvas({ id: canvasId });
        setCanvases((prev) => prev.filter((c) => c.id !== canvasId));
        if (selectedCanvasId === canvasId) {
          setSelectedCanvasId(null);
          clear();
          setCanvas(null);
        }
      } catch (err) {
        console.error('Erro ao excluir canvas:', err);
      }
    },
    [selectedCanvasId, deleteNarrationCanvas, clear, setCanvas]
  );

  // Adicionar nó de texto
  const handleAddTextCard = useCallback(() => {
    if (!currentCanvas) return;
    const { addNode } = useNarrationStore.getState();
    const newNode = {
      id: `node-${Date.now()}`,
      type: 'text_card' as const,
      position: { x: 400, y: 300 },
      width: 300,
      height: 200,
      data: {
        title: 'Nova Cena',
        content: '',
        style: 'neutral' as const,
        icon: undefined,
        fontSize: 16,
        textAlign: 'left' as const,
        isEditing: true,
      },
    };
    addNode(newNode);
  }, [currentCanvas]);

  // Adicionar grupo
  const handleAddGroup = useCallback(() => {
    if (!currentCanvas) return;
    const { addNode } = useNarrationStore.getState();
    const newNode = {
      id: `group-${Date.now()}`,
      type: 'group_frame' as const,
      position: { x: 100, y: 100 },
      width: 500,
      height: 400,
      data: {
        title: 'Novo Grupo',
        color: '#6B7280',
      },
    };
    addNode(newNode);
  }, [currentCanvas]);

  // Duplicar seleção
  const handleDuplicate = useCallback(() => {
    const { nodes: storeNodes, selectedNodeIds } = useNarrationStore.getState();
    if (selectedNodeIds.length === 0) return;
    const { addNode } = useNarrationStore.getState();
    selectedNodeIds.forEach((nodeId) => {
      const node = storeNodes.find((n) => n.id === nodeId);
      if (node) {
        addNode({
          ...node,
          id: `node-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          position: {
            x: node.position.x + 40,
            y: node.position.y + 40,
          },
        });
      }
    });
  }, []);

  // Undo/Redo placeholders (implementação futura com pilha de histórico)
  const handleUndo = useCallback(() => {
    console.log('Undo - implementar pilha de histórico');
  }, []);
  const handleRedo = useCallback(() => {
    console.log('Redo - implementar pilha de histórico');
  }, []);

  // Exportar PNG placeholder
  const handleExportPNG = useCallback(() => {
    console.log('Exportar PNG - implementar html-to-image');
  }, []);

  // Controles de viewport
  const handleFitView = useCallback(() => {
    console.log('Fit View - implementar via React Flow API');
  }, []);
  const handleZoomIn = useCallback(() => {
    console.log('Zoom In - implementar via React Flow API');
  }, []);
  const handleZoomOut = useCallback(() => {
    console.log('Zoom Out - implementar via React Flow API');
  }, []);

  // Callbacks do NarrationCanvas
  const onNodeDelete = useCallback((nodeId: string) => {
    const { removeNode } = useNarrationStore.getState();
    removeNode(nodeId);
  }, [removeNode]);

  const onNodeUpdate = useCallback(
    (nodeId: string, updates: Partial<import('./types').NarrationCanvasNode>) => {
      const { updateNode } = useNarrationStore.getState();
      updateNode(nodeId, updates);
    },
    [updateNode]
  );

  const onEdgeDelete = useCallback((edgeId: string) => {
    const { removeEdge } = useNarrationStore.getState();
    removeEdge(edgeId);
  }, [removeEdge]);

  const onNodeSelect = useCallback((nodeId: string) => {
    const { setSelectedNodeIds } = useNarrationStore.getState();
    setSelectedNodeIds([nodeId]);
  }, [setSelectedNodeIds]);

  const onCanvasResize = useCallback((width: number, height: number) => {
    // Placeholder para redimensionamento
  }, []);

  useEffect(() => {
    loadCanvases();
  }, [loadCanvases]);

  useEffect(() => {
    if (activeCampaignId) {
      // Não carrega automaticamente um canvas - usuário seleciona da lista
    }
  }, [activeCampaignId]);

  const activeCampaign = campaigns.find((c) => c.id === activeCampaignId);

  // Estado vazio - nenhuma campanha
  if (campaigns.length === 0 && !activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="dm-font-display dm-text-3xl dm-text-primary mb-2">
                Narrações
              </h1>
              <p className="dm-text-secondary">
                Canvas infinito para estruturação de enredos não-lineares.
              </p>
            </div>
          </div>
          <EmptyState
            icon="🏰"
            title="Nenhuma campanha ainda"
            description="Crie sua primeira campanha para começar a usar o canvas de narração."
          />
        </div>
      </div>
    );
  }

  // Estado vazio - nenhuma campanha ativa selecionada
  if (!activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="dm-font-display dm-text-3xl dm-text-primary mb-2">
                Narrações
              </h1>
              <p className="dm-text-secondary">
                Selecione uma campanha para acessar seus canvases de narração.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {campaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="dm-bg-slate dm-border-subtle hover:dm-shadow-lg cursor-pointer rounded-lg border p-5 transition-all"
                onClick={() => setActiveCampaign(campaign.id)}
              >
                <h3 className="dm-font-display dm-text-lg dm-text-primary">
                  {campaign.name}
                </h3>
                <p className="dm-text-sm dm-text-muted">{campaign.narrator}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Estado vazio - nenhum canvas criado
  if (canvases.length === 0 && !currentCanvas) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
        <header className="dm-bg-elevated dm-border-subtle border-b px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveCampaign(null)}
              className="dm-text-muted hover:dm-text-primary p-1 transition-colors"
              aria-label="Voltar"
            >
              ←
            </button>
            <div>
              <h1 className="dm-font-display dm-text-lg dm-text-primary">
                Narrações — {activeCampaign.name}
              </h1>
              <p className="dm-text-xs dm-text-muted">
                {activeCampaign.narrator} • {activeCampaign.system_type}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                // TODO: recarregar canvases
              }}
              leftIcon="🔄"
            >
              Atualizar
            </Button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-8 flex flex-col gap-6">
            <div>
              <h2 className="dm-font-display dm-text-xl dm-text-primary mb-2">
                Canvases de Narração
              </h2>
              <p className="dm-text-secondary">
                Crie seu primeiro canvas para começar a estruturar seu enredo.
              </p>
            </div>
            <div className="dm-bg-slate dm-border-subtle dm-shadow rounded-lg border p-8 text-center">
              <div className="dm-bg-elevated dm-border-subtle mb-4 flex h-16 w-16 items-center justify-center rounded-full border mx-auto">
                <span className="dm-accent-gold h-8 w-8">📜</span>
              </div>
              <h3 className="dm-font-display dm-text-lg dm-text-primary mb-2">
                Nenhum canvas ainda
              </h3>
              <p className="dm-text-secondary mb-6 max-w-sm">
                Crie um canvas para começar a adicionar cenas, grupos e conexões.
              </p>
              <div className="flex justify-center">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCreateCanvas();
                  }}
                  className="flex gap-2 max-w-md mx-auto"
                >
                  <Input
                    value={newCanvasTitle}
                    onChange={(e) => setNewCanvasTitle(e.target.value)}
                    placeholder="Nome do canvas (ex: Ato I - A Queda de Cormyr)"
                    className="flex-1"
                  />
                  <Button
                    variant="primary-gold"
                    size="sm"
                    disabled={!newCanvasTitle.trim() || isCreating}
                    onClick={handleCreateCanvas}
                  >
                    {isCreating ? 'Criando...' : 'Criar Canvas'}
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentCanvasSummary = canvases.find((c) => c.id === selectedCanvasId);

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
      {/* Cabeçalho */}
      <header className="dm-bg-elevated dm-border-subtle border-b px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setSelectedCanvasId(null);
              clear();
              setCanvas(null);
            }}
            className="dm-text-muted hover:dm-text-primary p-1 transition-colors"
            aria-label="Voltar"
          >
            ←
          </button>
          <div>
            <h1 className="dm-font-display dm-text-lg dm-text-primary">
              {currentCanvas?.title || currentCanvasSummary?.title}
            </h1>
            <p className="dm-text-xs dm-text-muted">
              {activeCampaign.narrator} • {activeCampaign.system_type}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              // TODO: recarregar canvas
            }}
            leftIcon="🔄"
          >
            Atualizar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setIsCreating(true);
            }}
            leftIcon="✚"
          >
            Novo Canvas
          </Button>
          {isCreating && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreateCanvas();
              }}
              className="flex items-center gap-2"
            >
              <Input
                value={newCanvasTitle}
                onChange={(e) => setNewCanvasTitle(e.target.value)}
                placeholder="Nome do canvas..."
                className="w-48 text-xs"
              />
              <Button
                variant="primary-gold"
                size="sm"
                disabled={!newCanvasTitle.trim()}
                onClick={handleCreateCanvas}
              >
                Criar
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsCreating(false)}
              >
                Cancelar
              </Button>
            </form>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-hidden relative">
        {/* Canvas principal */}
        <NarrationCanvas
          canvasId={currentCanvas?.id || ''}
          onSave={(state) => {
            // Salvamento tratado pelo auto-save debounced acima
          }}
          onNodeDelete={onNodeDelete}
          onNodeUpdate={onNodeUpdate}
          onEdgeDelete={onEdgeDelete}
          onNodeSelect={onNodeSelect}
          onCanvasResize={onCanvasResize}
        />

        {/* MiniMap */}
        <NarrationMiniMap />

        {/* Floating Toolbar */}
        <FloatingToolbar
          onAddTextCard={handleAddTextCard}
          onAddGroup={handleAddGroup}
          onDuplicate={handleDuplicate}
          onExportPNG={handleExportPNG}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onFitView={handleFitView}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
        />

        {/* Indicador de salvamento */}
        {isSaving && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2 bg-crimson/10 border border-crimson/30 rounded-full text-xs text-crimson">
            <span className="animate-pulse">●</span>
            Salvando...
          </div>
        )}
      </div>

      {/* Lista lateral de canvases (quando não há canvas selecionado ou como painel) */}
      {currentCanvas && (
        <div className="absolute top-6 right-6 w-80 z-50">
          <Card>
            <CardHeader
              title="Canvases da Campanha"
              subtitle={`Selecionado: ${currentCanvas.title}`}
              icon="📜"
            />
            <div className="p-4 space-y-2">
              {canvases.map((canvas) => (
                <button
                  key={canvas.id}
                  onClick={() => loadCanvas(canvas.id)}
                  className={[
                    'flex items-center gap-3 rounded-md border p-2.5 text-left transition-colors text-sm',
                    canvas.id === currentCanvas.id
                      ? 'bg-gold/20 border-gold/50 text-gold'
                      : 'dm-text-secondary hover:dm-text-primary hover:bg-interactive/50 border-transparent',
                  ].join('')}
                >
                  <RpgIcon name="game-icons:scroll" size="xs" variant="default" />
                  <div className="flex-1 min-w-0">
                    <div className="dm-font-ui truncate">{canvas.title}</div>
                    <div className="dm-text-[10px] dm-text-muted truncate">
                      {canvas.node_count} nós • {canvas.edge_count} conexões
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCanvas(canvas.id);
                    }}
                    className="dm-text-crimson hover:dm-bg-crimson/10 rounded p-1 opacity-0 group-hover:opacity-100"
                    aria-label={`Excluir ${canvas.title}`}
                  >
                    ✕
                  </button>
                </button>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// Input precisa ser importado aqui para o formulário de criação
import { Input } from '@shared/components/ui';
import { NarrationGroupFrame } from './components/NarrationGroupFrame';

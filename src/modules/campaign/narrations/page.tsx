/* ============================================================================
   DungeonMaster — Narration Canvas Page (Passo 10/50 + Passo 11/50)
   Tela do canvas infinito de narração com entidade embutida (Entity Embed),
   hidratação em lote via FTS5 e deep-linking entre módulos.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import {
  listNarrationCanvases,
  createNarrationCanvas,
  getNarrationCanvas,
  saveNarrationCanvasState,
  deleteNarrationCanvas,
  hydrateCanvasEntities,
  useNarrationStore,
  NarrationCanvasSummary,
} from '.';
import {
  FloatingToolbar,
  NarrationCanvas,
  NarrationMiniMap,
  EntitySidebar,
  EntityInspectorDrawer,
} from './components';
import { Card, CardHeader } from '@shared/components/ui';
import { Button } from '@shared/components/ui';
import { Input } from '@shared/components/ui';
import { EmptyState } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import type {
  EntityType,
  HydratedEntitySummary,
  NarrationCanvasNode,
} from './types';

const SAVE_DEBOUNCE_MS = 1000;

const ENTITY_TYPE_TO_TAB: Record<string, string> = {
  NPC: 'npcs',
  SHEET: 'sheets',
  LOCATION: 'locations',
  QUEST: 'quests',
  MAP: 'world-map',
  GRID: 'grids',
};

export function NarrationCanvasPage() {
  const {
    activeCampaignId,
    campaigns,
    setActiveCampaign,
  } = useCampaignStore();
  const {
    currentCanvas,
    nodes,
    edges,
    viewport,
    isSaving,
    setCanvas,
    loadFromCanvas,
    clear,
    saveToState,
    hydratedEntities,
    hydrateEntities,
  } = useNarrationStore();

  const [canvases, setCanvases] = useState<NarrationCanvasSummary[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newCanvasTitle, setNewCanvasTitle] = useState('');
  const [selectedCanvasId, setSelectedCanvasId] = useState<string | null>(null);
  const [saveTimeout, setSaveTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [entitySidebarOpen, setEntitySidebarOpen] = useState(false);
  const [inspectorEntity, setInspectorEntity] = useState<{
    entityType: EntityType;
    entityId: string;
  } | null>(null);
  const [entityDropData, setEntityDropData] = useState<{
    entityType: EntityType;
    entityId: string;
  } | null>(null);

  // Carregar canvases da campanha ativa
  const loadCanvases = useCallback(async () => {
    if (!activeCampaignId) return;
    try {
      const response = await listNarrationCanvases(activeCampaignId);
      setCanvases(response.canvases);
    } catch (err) {
      console.error('Erro ao carregar canvases:', err);
    }
  }, [activeCampaignId]);

  // Carregar um canvas específico
  const loadCanvas = useCallback(
    async (canvasId: string) => {
      try {
        const response = await getNarrationCanvas(canvasId);
        setSelectedCanvasId(canvasId);
        loadFromCanvas(response.canvas);
        setCanvas(response.canvas);
      } catch (err) {
        console.error('Erro ao carregar canvas:', err);
      }
    },
    [loadFromCanvas, setCanvas]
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
      setCanvases((prev) => [...prev, response.canvas as unknown as NarrationCanvasSummary]);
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
    if (!currentCanvas?.id) return;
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
          setCanvas(null as any);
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
    addNode({
      id: `node-${Date.now()}`,
      type: 'text_card',
      position: { x: 400, y: 300 },
      width: 300,
      height: 200,
      data: {
        title: 'Nova Cena',
        content: '',
        style: 'neutral',
        icon: undefined,
        fontSize: 16,
        textAlign: 'left',
        isEditing: true,
      },
    });
  }, [currentCanvas]);

  // Adicionar grupo
  const handleAddGroup = useCallback(() => {
    if (!currentCanvas) return;
    const { addNode } = useNarrationStore.getState();
    addNode({
      id: `group-${Date.now()}`,
      type: 'group_frame',
      position: { x: 100, y: 100 },
      width: 500,
      height: 400,
      data: {
        title: 'Novo Grupo',
        color: '#6B7280',
      },
    });
  }, [currentCanvas]);

  // Adicionar entidade vinculada ao canvas
  const handleAddEntityNode = useCallback(
    (entityType: EntityType, entityId: string) => {
      if (!currentCanvas) return;
      const { addNode } = useNarrationStore.getState();
      const entity = hydratedEntities.get(`${entityType}:${entityId}`);
      addNode({
        id: `entity-${Date.now()}`,
        type: 'entity_embed',
        position: { x: 400, y: 300 },
        width: 260,
        height: 180,
        data: {
          entity_type: entityType,
          entity_id: entityId,
          title: entity?.title || 'Entidade',
          subtitle: entity?.subtitle ?? null,
          status: entity?.status ?? null,
          is_deleted: entity?.is_deleted ?? false,
          portrait_path: entity?.portrait_path ?? null,
          extra: entity?.extra ?? {},
          is_inspecting: false,
        },
      });
      setEntityDropData(null);
    },
    [currentCanvas, hydratedEntities]
  );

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

  // Undo/Redo placeholders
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

  // Controles de viewport placeholders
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
  }, []);

  const onNodeUpdate = useCallback(
    (id: string, updates: Partial<NarrationCanvasNode>) => {
      const { updateNode } = useNarrationStore.getState();
      updateNode(id, updates);
    },
    []
  );

  const onEdgeDelete = useCallback((edgeId: string) => {
    const { removeEdge } = useNarrationStore.getState();
    removeEdge(edgeId);
  }, []);

  const onNodeSelect = useCallback((id: string) => {
    const { setSelectedNodeIds } = useNarrationStore.getState();
    setSelectedNodeIds([id]);
  }, []);

  const onCanvasResize = useCallback((width: number, height: number) => {
    // placeholder
  }, []);

  // Drop de entidade do sidebar para o canvas
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const type = e.dataTransfer.getData('application/dungeonmaster-entity');
      if (!type) return;
      try {
        const { entity_type, entity_id } = JSON.parse(type);
        handleAddEntityNode(entity_type as EntityType, entity_id);
      } catch (err) {
        console.error('Erro ao processar drop:', err);
      }
    },
    [handleAddEntityNode]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  useEffect(() => {
    loadCanvases();
  }, [loadCanvases]);

  const activeCampaign = campaigns.find((c) => c.id === activeCampaignId);
  const campaignName = activeCampaign?.name || '';
  const campaignSystem = activeCampaign?.system_type || '';
  const campaignNarrator = activeCampaign?.narrator || '';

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
                Narrações — {campaignName}
              </h1>
              <p className="dm-text-xs dm-text-muted">
                {campaignNarrator} • {campaignSystem}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadCanvases}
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

  return (
    <div
      className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden relative"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Cabeçalho */}
      <header className="dm-bg-elevated dm-border-subtle border-b px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setSelectedCanvasId(null);
              clear();
              setCanvas(null as any);
            }}
            className="dm-text-muted hover:dm-text-primary p-1 transition-colors"
            aria-label="Voltar"
          >
            ←
          </button>
          <div>
            <h1 className="dm-font-display dm-text-lg dm-text-primary">
              {currentCanvas?.title || ''}
            </h1>
            <p className="dm-text-xs dm-text-muted">
              {campaignNarrator} • {campaignSystem}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadCanvases}
            leftIcon="🔄"
          >
            Atualizar
          </Button>
          {isCreating ? (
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
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsCreating(true)}
                leftIcon="✚"
              >
                Novo Canvas
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEntitySidebarOpen(true)}
                leftIcon="📚"
              >
                Acervo
              </Button>
            </>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-hidden relative">
        {/* Canvas principal */}
        <NarrationCanvas
          _canvasId={currentCanvas?.id || ''}
          _onSave={() => {}}
          _onNodeDelete={onNodeDelete}
          _onNodeUpdate={onNodeUpdate}
          _onEdgeDelete={onEdgeDelete}
          _onNodeSelect={onNodeSelect}
          _onCanvasResize={onCanvasResize}
        />
        <NarrationMiniMap />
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
          onLinkEntity={() => setEntitySidebarOpen(true)}
          onToggleEntitySidebar={() => setEntitySidebarOpen(!entitySidebarOpen)}
        />
        {/* Indicador de salvamento */}
        {isSaving && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2 bg-crimson/10 border border-crimson/30 rounded-full text-xs text-crimson">
            <span className="animate-pulse">●</span>
            Salvando...
          </div>
        )}
      </div>

      {/* Painel lateral de canvases */}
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

      {/* Entity Sidebar (Acervo de entidades) */}
      {entitySidebarOpen && (
        <EntitySidebar
          campaignId={activeCampaignId!}
          isOpen={entitySidebarOpen}
          onClose={() => setEntitySidebarOpen(false)}
          onAddEntity={handleAddEntityNode}
        />
      )}

      {/* Entity Inspector Drawer */}
      {inspectorEntity && (
        <EntityInspectorDrawer
          entityType={inspectorEntity.entityType}
          entityId={inspectorEntity.entityId}
          isOpen={!!inspectorEntity}
          onClose={() => setInspectorEntity(null)}
          onOpenInDedicatedTab={(tabId, entityId) => {
            setInspectorEntity(null);
            // Despachar evento para o AppShell abrir a aba
            window.dispatchEvent(
              new CustomEvent('dm-navigate-to-entity', {
                detail: { tabId, entityId },
              })
            );
          }}
        />
      )}
    </div>
  );
}

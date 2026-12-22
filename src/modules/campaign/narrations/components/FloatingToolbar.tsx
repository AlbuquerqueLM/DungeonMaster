/* ============================================================================
   DungeonMaster — FloatingToolbar (Passo 10/50)
   Barra de ferramentas flutuante do canvas de narração.
   Botões rápidos para adicionar cards, grupos, desfazer/refazer, duplicar,
   exportar e controles de viewport.
   ============================================================================ */

import { Button } from '@shared/components/ui';
import { useNarrationStore } from '../store';

interface FloatingToolbarProps {
  onAddTextCard: () => void;
  onAddGroup: () => void;
  onDuplicate: () => void;
  onExportPNG: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onFitView: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onLinkEntity: () => void;
  onToggleEntitySidebar: () => void;
}

export function FloatingToolbar({
  onAddTextCard,
  onAddGroup,
  onDuplicate,
  onExportPNG,
  onUndo,
  onRedo,
  onFitView,
  onZoomIn,
  onZoomOut,
  onLinkEntity,
  onToggleEntitySidebar,
}: FloatingToolbarProps) {
  const { isSaving } = useNarrationStore();

  const toolbarActions = [
    {
      id: 'add-card',
      label: 'Card de Cena',
      icon: 'game-icons:node-tree',
      onClick: onAddTextCard,
    },
    {
      id: 'add-group',
      label: 'Grupo / Ato',
      icon: 'game-icons:folder',
      onClick: onAddGroup,
    },
    {
      id: 'duplicate',
      label: 'Duplicar (Ctrl+D)',
      icon: 'game-icons:copy',
      onClick: onDuplicate,
    },
    {
      id: 'undo',
      label: 'Desfazer (Ctrl+Z)',
      icon: 'game-icons:undo',
      onClick: onUndo,
    },
    {
      id: 'redo',
      label: 'Refazer (Ctrl+Y)',
      icon: 'game-icons:redo',
      onClick: onRedo,
    },
    {
      id: 'export',
      label: 'Exportar PNG',
      icon: 'game-icons:image-export',
      onClick: onExportPNG,
    },
    {
      id: 'link-entity',
      label: 'Vincular Entidade',
      icon: 'game-icons:link',
      onClick: onLinkEntity,
    },
    {
      id: 'entity-sidebar',
      label: 'Acervo',
      icon: 'game-icons:library',
      onClick: onToggleEntitySidebar,
    },
    {
      id: 'fit-view',
      label: 'Ajustar Visualização',
      icon: 'game-icons:magnifying-glass',
      onClick: onFitView,
    },
    {
      id: 'zoom-in',
      label: 'Zoom +',
      icon: 'game-icons:zoom-in',
      onClick: onZoomIn,
    },
    {
      id: 'zoom-out',
      label: 'Zoom -',
      icon: 'game-icons:zoom-out',
      onClick: onZoomOut,
    },
  ];

  return (
    <div className="fixed top-6 left-6 z-50 flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {toolbarActions.map((action) => (
          <Button
            key={action.id}
            variant="outline"
            size="sm"
            onClick={action.onClick}
            className="flex items-center gap-1.5 text-xs whitespace-nowrap"
            leftIcon={action.icon}
          >
            {action.label}
          </Button>
        ))}
      </div>
      {isSaving && (
        <div className="flex items-center gap-2 px-2 py-1 bg-crimson/10 border border-crimson/30 rounded-md text-xs text-crimson">
          <span className="animate-pulse">●</span>
          Salvando canvas...
        </div>
      )}
    </div>
  );
}

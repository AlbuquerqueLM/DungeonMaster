/* ============================================================================
   DungeonMaster — NarrationGroupFrame (Passo 10/50)
   Nó grupo customizado do React Flow para agrupar cards em atos/capítulos.
   Container translúcido que move todos os cards contidos ao ser arrastado.
   ============================================================================ */

import { useCallback, useState } from 'react';
import { Handle, Position, useReactFlow } from '@xyflow/react';
import { RpgIcon } from '@shared/components/icons';
import { Input } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import { Button } from '@shared/components/ui';
import type { NarrationCanvasNode } from '../../types';

interface NarrationGroupFrameProps {
  id: string;
  data: { title: string; color?: string };
  width: number;
  height: number;
  selected: boolean;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<import('../../types').NarrationCanvasNode>) => void;
  onSelect: (id: string) => void;
}

export function NarrationGroupFrame({
  id,
  data,
  width,
  height,
  selected,
  onDelete,
  onUpdate,
  onSelect,
}: NarrationGroupFrameProps) {
  const { setNodes } = useReactFlow();
  const [isTitleEditing, setIsTitleEditing] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [nodeWidth, setNodeWidth] = useState(width);
  const [nodeHeight, setNodeHeight] = useState(height);

  const titleRef = useRef<HTMLInputElement | null>(null);

  const groupColor = data.color || '#6B7280';

  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onUpdate(id, { data: { ...data, title: e.target.value } });
    },
    [id, data, onUpdate]
  );

  const handleStartTitleEdit = useCallback(() => {
    setIsTitleEditing(true);
  }, []);

  const handleEndTitleEdit = useCallback(() => {
    setIsTitleEditing(false);
    if (titleRef.current) {
      onUpdate(id, { data: { ...data, title: titleRef.current.value } });
    }
  }, [id, data, onUpdate]);

  const handleResize = useCallback(
    (newWidth: number, newHeight: number) => {
      setNodeWidth(Math.max(300, newWidth));
      setNodeHeight(Math.max(200, newHeight));
      onUpdate(id, {
        width: Math.max(300, newWidth),
        height: Math.max(200, newHeight),
      });
    },
    [id, onUpdate]
  );

  const handleDelete = useCallback(() => {
    onDelete(id);
  }, [id, onDelete]);

  const toggleSelection = useCallback(() => {
    onSelect(id);
  }, [id, onSelect]);

  const borderStyle = {
    borderColor: groupColor,
    borderWidth: selected ? 2 : 1,
    borderRadius: 8,
    backgroundColor: selected ? `rgba(${hexToRgb(groupColor)}, 0.1)` : 'transparent',
  };

  const headerStyle = {
    backgroundColor: selected ? groupColor : 'transparent',
    color: selected ? '#111827' : '#6B7280',
  };

  return (
    <div
      className="relative group"
      style={{
        width: nodeWidth,
        height: nodeHeight,
        border: `${borderStyle.borderWidth}px solid ${borderStyle.borderColor}`,
        borderRadius: borderStyle.borderRadius,
        backgroundColor: borderStyle.backgroundColor,
        transition: 'all 0.2s ease',
        boxShadow: selected
          ? `0 0 20px ${groupColor}40`
          : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={toggleSelection}
    >
      {/* Cabeçalho do grupo */}
      <div
        className="flex items-center justify-between border-b px-4 py-2"
        style={{ ...headerStyle, cursor: 'move' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <RpgIcon name="game-icons:folder" size="sm" variant="default" />
          {isTitleEditing ? (
            <Input
              ref={titleRef}
              value={data.title}
              onBlur={handleEndTitleEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleEndTitleEdit();
                if (e.key === 'Escape') setIsTitleEditing(false);
              }}
              className="bg-transparent border-none text-sm font-bold w-full focus:ring-0 py-0 px-0"
              autoFocus
            />
          ) : (
            <h3
              className="text-sm font-bold truncate"
              onDoubleClick={handleStartTitleEdit}
              title={data.title}
            >
              {data.title || 'Grupo Sem Título'}
            </h3>
          )}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Badge variant="slate" className="text-xs">
            Grupo
          </Badge>
          {selected && (
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete();
              }}
              className="p-1"
            >
              ✕
            </Button>
          )}
        </div>
      </div>

      {/* Área de conteúdo do grupo (onde os cards ficam dentro) */}
      <div className="flex-1 overflow-hidden relative">
        {/* Placeholder quando vazio */}
        {!selected && !isHovered && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 text-xs">
            <p>Arraste cards para dentro deste grupo</p>
          </div>
        )}
      </div>

      {/* Alça de redimensionamento inferior-direita */}
      {selected && (
        <div className="absolute -bottom-1 -right-1 w-4 h-4 cursor-se-resize">
          <div className="w-full h-full border-t border-r border-gray-500/50" />
        </div>
      )}
      {/* Handles de conexão */}
      <Handle type="target" position={Position.Top} id="top" className="z-10" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="z-10" />
      <Handle type="target" position={Position.Left} id="left" className="z-10" />
      <Handle type="source" position={Position.Right} id="right" className="z-10" />
    </div>
  );
}

function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '107, 114, 128';
}

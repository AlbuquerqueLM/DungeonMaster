/* ============================================================================
   DungeonMaster — NarrationGroupFrame (Passo 10/50)
   Nó grupo customizado do React Flow para agrupar cards em atos/capítulos.
   ============================================================================ */

import { useCallback, useRef, useState } from 'react';
import { Handle, Position } from '@xyflow/react';
import { RpgIcon } from '@shared/components/icons';
import { Input } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import { Button } from '@shared/components/ui';
import type { NarrationCanvasNode } from '../types';

interface NarrationGroupFrameProps {
  id: string;
  data: { title: string; color?: string };
  width: number;
  height: number;
  selected: boolean;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<NarrationCanvasNode>) => void;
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
  const [isTitleEditing, setIsTitleEditing] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const titleRef = useRef<HTMLInputElement | null>(null);

  const groupColor = data.color || '#6B7280';

  const handleStartTitleEdit = useCallback(() => {
    setIsTitleEditing(true);
  }, []);

  const handleEndTitleEdit = useCallback(() => {
    setIsTitleEditing(false);
    const val = titleRef.current?.value ?? '';
    onUpdate(id, { data: { ...data, title: val } });
  }, [id, data, onUpdate]);

  const handleDelete = useCallback(() => {
    onDelete(id);
  }, [id, onDelete]);

  const toggleSelection = useCallback(() => {
    onSelect(id);
  }, [id, onSelect]);

  const hexToRgb = (hex: string): string => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? `${parseInt(result[1] ?? '0', 16)}, ${parseInt(result[2] ?? '0', 16)}, ${parseInt(result[3] ?? '0', 16)}`
      : '107, 114, 128';
  };

  return (
    <div
      className="relative group"
      style={{
        width,
        height,
        border: `${selected ? 2 : 1}px solid ${groupColor}`,
        borderRadius: 8,
        backgroundColor: selected
          ? `rgba(${hexToRgb(groupColor)}, 0.1)`
          : 'transparent',
        transition: 'all 0.2s ease',
        boxShadow: selected
          ? `0 0 20px ${groupColor}40`
          : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={toggleSelection}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-2"
        style={{
          backgroundColor: selected ? groupColor : 'transparent',
          color: selected ? '#111827' : '#6B7280',
          cursor: 'move',
        }}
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
      <div className="flex-1 overflow-hidden relative">
        {!selected && !isHovered && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 text-xs">
            <p>Arraste cards para dentro deste grupo</p>
          </div>
        )}
      </div>
      <Handle type="target" position={Position.Top} id="top" className="z-10" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="z-10" />
      <Handle type="target" position={Position.Left} id="left" className="z-10" />
      <Handle type="source" position={Position.Right} id="right" className="z-10" />
    </div>
  );
}

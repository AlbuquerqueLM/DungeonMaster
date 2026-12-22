/* ============================================================================
   DungeonMaster — NarrationTextCard (Passo 10/50)
   Nó customizado do React Flow para cards de cena/enredo na narração.
   Suporta redimensionamento, edição de título e corpo (Markdown),
   estilos de borda/cabeçalho, ícone RPG e controle de tipografia.
   ============================================================================ */

import { useCallback, useRef, useState } from 'react';
import { Handle, Position, useReactFlow } from '@xyflow/react';
import { RpgIcon } from '@shared/components/icons';
import { Button } from '@shared/components/ui';
import { Input } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import type {
  NarrationCanvasNode,
  NarrationCardData,
  NarrationCardStyle,
} from '../types';

const MIN_WIDTH = 240;
const MIN_HEIGHT = 160;

const STYLE_CONFIG: Record<NarrationCardStyle, { label: string; color: string }> = {
  neutral: { label: 'Neutro', color: '#6B7280' },
  gold: { label: 'Dourado', color: '#D4AF37' },
  crimson: { label: 'Carmesim', color: '#DC2626' },
  emerald: { label: 'Esmeralda', color: '#10B981' },
  arcane: { label: 'Índigo', color: '#6366F1' },
};

interface NarrationTextCardProps {
  id: string;
  data: NarrationCardData;
  width: number;
  height: number;
  selected: boolean;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<NarrationCanvasNode>) => void;
  onSelect: (id: string) => void;
}

export function NarrationTextCard({
  id,
  data,
  width,
  height,
  selected,
  onDelete,
  onUpdate,
  onSelect,
}: NarrationTextCardProps) {
  const { setNodes } = useReactFlow();
  const [isEditing, setIsEditing] = useState(data.isEditing);
  const [isTitleEditing, setIsTitleEditing] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [nodeWidth, setNodeWidth] = useState(width);
  const [nodeHeight, setNodeHeight] = useState(height);

  const titleRef = useRef<HTMLInputElement | null>(null);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  const styleConfig = STYLE_CONFIG[data.style as NarrationCardStyle] || STYLE_CONFIG.neutral;

  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newData: NarrationCardData = { ...data, title: e.target.value } as NarrationCardData;
      onUpdate(id, { data: newData });
    },
    [id, data, onUpdate]
  );

  const handleContentChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newData: NarrationCardData = { ...data, content: e.target.value } as NarrationCardData;
      onUpdate(id, { data: newData });
    },
    [id, data, onUpdate]
  );

  const handleStyleChange = useCallback(
    (style: NarrationCardStyle) => {
      const newData: NarrationCardData = { ...data, style } as NarrationCardData;
      onUpdate(id, { data: newData });
    },
    [id, data, onUpdate]
  );

  const handleFontSizeChange = useCallback(
    (size: number) => {
      const newData: NarrationCardData = { ...data, fontSize: size } as NarrationCardData;
      onUpdate(id, { data: newData });
    },
    [id, data, onUpdate]
  );

  const handleTextAlignChange = useCallback(
    (align: 'left' | 'center' | 'right') => {
      const newData: NarrationCardData = { ...data, textAlign: align } as NarrationCardData;
      onUpdate(id, { data: newData });
    },
    [id, data, onUpdate]
  );

  const handleIconChange = useCallback(
    (icon: string | undefined) => {
      const newData: NarrationCardData = {
        ...data,
        icon: icon ?? undefined,
      } as NarrationCardData;
      onUpdate(id, { data: newData });
    },
    [id, data, onUpdate]
  );

  const handleResize = useCallback(
    (newWidth: number, newHeight: number) => {
      setNodeWidth(Math.max(MIN_WIDTH, newWidth));
      setNodeHeight(Math.max(MIN_HEIGHT, newHeight));
      onUpdate(id, {
        width: Math.max(MIN_WIDTH, newWidth),
        height: Math.max(MIN_HEIGHT, newHeight),
      });
    },
    [id, onUpdate]
  );

  const handleDelete = useCallback(() => {
    onDelete(id);
  }, [id, onDelete]);

  const handleToggleEdit = useCallback(() => {
    setIsEditing((prev) => {
      const newValue = !prev;
      onUpdate(id, { data: { ...data, isEditing: newValue } });
      return newValue;
    });
  }, [id, data, isEditing, onUpdate]);

  const handleStartTitleEdit = useCallback(() => {
    setIsTitleEditing(true);
  }, []);

  const handleEndTitleEdit = useCallback(() => {
    setIsTitleEditing(false);
    if (titleRef.current) {
      const newData: NarrationCardData = {
        ...data,
        title: titleRef.current.value,
      };
      onUpdate(id, { data: newData });
    }
  }, [id, data, onUpdate]);

  const toggleSelection = useCallback(() => {
    onSelect(id);
  }, [id, onSelect]);

  const cardStyle = {
    borderColor: styleConfig.color,
    borderWidth: selected ? 2 : 1,
    borderRadius: 8,
    backgroundColor: selected ? 'rgba(212, 175, 55, 0.1)' : 'transparent',
  };

  const contentStyle = {
    fontSize: `${data.fontSize}px`,
    textAlign: data.textAlign,
    color: selected ? '#E5E7EB' : '#9CA3AF',
  };

  const headerStyle = {
    backgroundColor: selected ? styleConfig.color : 'transparent',
    color: selected ? '#111827' : '#6B7280',
  };

  return (
    <div
      className="relative group"
      style={{
        width: nodeWidth,
        height: nodeHeight,
        border: `${cardStyle.borderWidth}px solid ${cardStyle.borderColor}`,
        borderRadius: cardStyle.borderRadius,
        backgroundColor: cardStyle.backgroundColor,
        transition: 'all 0.2s ease',
        boxShadow: selected
          ? `0 0 20px ${styleConfig.color}40`
          : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={toggleSelection}
    >
      {/* Cabeçalho do card */}
      <div
        className="flex items-center justify-between border-b px-4 py-2"
        style={{ ...headerStyle, cursor: 'move' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {data.icon && (
            <div className="shrink-0">
              <RpgIcon name={data.icon} size="sm" variant="default" />
            </div>
          )}
          {isTitleEditing ? (
            <Input
              ref={titleRef}
              value={data.title}
              onBlur={handleEndTitleEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleEndTitleEdit();
                if (e.key === 'Escape') {
                  setIsTitleEditing(false);
                }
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
              {data.title || 'Sem Título'}
            </h3>
          )}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Badge variant={data.style as any} className="text-xs">
            {styleConfig.label}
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

      {/* Corpo do card (Markdown) */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {isEditing ? (
          <textarea
            ref={contentRef}
            value={data.content}
            onChange={handleContentChange}
            className="w-full h-full p-4 bg-transparent border-none text-sm focus:ring-0 resize-none"
            placeholder="Escreva sua cena, enredo ou anotações em Markdown..."
            style={contentStyle}
          />
        ) : (
          <div
            className="overflow-y-auto p-4 text-sm"
            style={contentStyle}
            onDoubleClick={handleToggleEdit}
            dangerouslySetInnerHTML={{
              __html: data.content
                ?.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/^(### .*)$/gm, '<h4 class="text-lg font-bold mt-2 mb-1">$1</h4>')
                .replace(/^(## .*)$/gm, '<h3 class="text-xl font-bold mt-3 mb-1">$1</h3>')
                .replace(/^(# .*)$/gm, '<h2 class="text-2xl font-bold mt-4 mb-2">$1</h2>')
                .replace(/^- (.*)$/gm, '<li class="list-disc ml-4 mb-1">$1</li>')
                .replace(/^\d+\. (.*)$/gm, '<li class="list-decimal ml-4 mb-1">$1</li>')
                .replace(/^(> .*)$/gm, '<blockquote class="border-l-2 border-gray-500 pl-2 italic text-gray-400 mb-2">$1</blockquote>')
                .replace(/\n/g, '<br>')
                || '',
            }}
          />
        )}
      </div>

      {/* Alças de redimensionamento (apenas quando selecionado) */}
      {selected && (
        <div className="absolute -bottom-1 -right-1 w-4 h-4 cursor-se-resize">
          <div className="w-full h-full border-t border-r border-gray-500/50" />
        </div>
      )}
      {/* Handle superior (entrada) */}
      <Handle type="target" position={Position.Top} id="top" className="z-10" />
      {/* Handle inferior (saída) */}
      <Handle type="source" position={Position.Bottom} id="bottom" className="z-10" />
      {/* Handle esquerdo (entrada) */}
      <Handle type="target" position={Position.Left} id="left" className="z-10" />
      {/* Handle direito (saída) */}
      <Handle type="source" position={Position.Right} id="right" className="z-10" />

      {/* Toolbar flutuante (apenas quando selecionado e hover) */}
      {selected && isHovered && (
        <div
          className="absolute -top-10 left-1/2 -translate-x-1/2 flex gap-1 bg-gray-800 border border-gray-600 rounded-lg p-1.5 shadow-2xl z-50"
        >
          <div className="flex items-center gap-2 px-2 py-1 text-xs text-gray-400">
            <span className="font-bold">Estilo:</span>
            {Object.entries(STYLE_CONFIG).map(([key, config]) => (
              <button
                key={key}
                onClick={() => handleStyleChange(key as NarrationCardStyle)}
                className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                  data.style === key
                    ? `border-${key === 'gold' ? 'yellow' : key === 'crimson' ? 'red' : key === 'emerald' ? 'green' : key === 'arcane' ? 'indigo' : 'gray'}-500 bg-${key === 'gold' ? 'yellow' : key === 'crimson' ? 'red' : key === 'emerald' ? 'green' : key === 'arcane' ? 'indigo' : 'gray'}/20`
                    : 'border-transparent hover:border-gray-400/50'
                }`}
                title={config.label}
              >
                <span style={{ color: config.color }}>{config.label[0]}</span>
              </button>
            ))}
          </div>
          <div className="w-px h-4 bg-gray-600 mx-1" />
          <div className="flex items-center gap-2 px-2 py-1 text-xs text-gray-400">
            <span className="font-bold">Tamanho:</span>
            <button
              onClick={() => handleFontSizeChange(Math.max(12, data.fontSize - 2))}
              className="w-6 h-6 rounded bg-gray-700 hover:bg-gray-600 flex items-center justify-center"
              title="Diminuir fonte"
            >
              −
            </button>
            <span className="w-6 text-center">{data.fontSize}px</span>
            <button
              onClick={() => handleFontSizeChange(Math.min(48, data.fontSize + 2))}
              className="w-6 h-6 rounded bg-gray-700 hover:bg-gray-600 flex items-center justify-center"
              title="Aumentar fonte"
            >
              +
            </button>
          </div>
          <div className="w-px h-4 bg-gray-600 mx-1" />
          <div className="flex items-center gap-2 px-2 py-1 text-xs text-gray-400">
            <span className="font-bold">Alinhar:</span>
            <button
              onClick={() => handleTextAlignChange('left')}
              className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${
                data.textAlign === 'left' ? 'bg-gray-600' : 'hover:bg-gray-600/50'
              }`}
              title="Esquerda"
            >
                            ←
                          </button>
            <button
              onClick={() => handleTextAlignChange('center')}
              className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${
                data.textAlign === 'center' ? 'bg-gray-600' : 'hover:bg-gray-600/50'
              }`}
              title="Centro"
            >
              ↔
            </button>
            <button
              onClick={() => handleTextAlignChange('right')}
              className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${
                data.textAlign === 'right' ? 'bg-gray-600' : 'hover:bg-gray-600/50'
              }`}
              title="Direita"
            >
              →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

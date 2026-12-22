/* ============================================================================
   DungeonMaster — NodeResizer (Passo 10/50)
   Alças de redimensionamento para cards de narração no canvas.
   ============================================================================ */

import { useCallback, useState } from 'react';

interface NodeResizerProps {
  width: number;
  height: number;
  onResize: (width: number, height: number) => void;
  className?: string;
}

export function NodeResizer({
  width,
  height,
  onResize,
  className = '',
}: NodeResizerProps) {
  const [isResizing, setIsResizing] = useState(false);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsResizing(true);
    },
    []
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isResizing) return;
      // A largura/altura mínima é de 120px / 80px
      const newWidth = Math.max(120, e.clientX - width + 120);
      const newHeight = Math.max(80, e.clientY - height + 80);
      onResize(newWidth, newHeight);
    },
    [isResizing, width, height, onResize]
  );

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  return (
    <div
      className={[
        'absolute -bottom-1 -right-1 flex items-end justify-end gap-1',
        className,
      ].join('')}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
    </div>
  );
}

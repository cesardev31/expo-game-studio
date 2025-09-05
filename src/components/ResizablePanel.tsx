import { useState, useRef, useEffect, ReactNode } from 'react';

interface ResizablePanelProps {
  title: string;
  children: ReactNode;
  initialWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  position: 'left' | 'right';
  onWidthChange?: (width: number) => void;
}

export function ResizablePanel({
  title,
  children,
  initialWidth = 250,
  minWidth = 200,
  maxWidth = 500,
  position,
  onWidthChange
}: ResizablePanelProps) {
  const [width, setWidth] = useState(initialWidth);
  const [isResizing, setIsResizing] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    startXRef.current = e.clientX;
    startWidthRef.current = width;
    e.preventDefault();
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const deltaX = position === 'left' ? 
        e.clientX - startXRef.current : 
        startXRef.current - e.clientX;
      
      const newWidth = Math.max(
        minWidth,
        Math.min(maxWidth, startWidthRef.current + deltaX)
      );

      setWidth(newWidth);
      onWidthChange?.(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, minWidth, maxWidth, position, onWidthChange]);

  return (
    <div 
      ref={panelRef}
      className="resizable-panel"
      style={{ 
        width: isCollapsed ? 'auto' : width,
        minWidth: isCollapsed ? 'auto' : minWidth
      }}
    >
      <div className="panel-header">
        <h4>{title}</h4>
        <button 
          className="panel-toggle"
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? 'Expand' : 'Collapse'}
        >
          {isCollapsed ? '▶' : '◀'}
        </button>
      </div>
      
      {!isCollapsed && (
        <>
          <div style={{ flex: 1, overflow: 'auto' }}>
            {children}
          </div>
          
          <div
            className={`resize-handle resize-handle-${position}`}
            onMouseDown={handleMouseDown}
          />
        </>
      )}
    </div>
  );
}

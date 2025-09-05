import { useState, useRef, useEffect } from 'react';
import { IntegratedTerminal } from './IntegratedTerminal';

interface ResizableTerminalProps {
  workingDirectory?: string;
}

export function ResizableTerminal({ workingDirectory }: ResizableTerminalProps) {
  // Load saved height from localStorage or default to 200
  const [height, setHeight] = useState(() => {
    const saved = localStorage.getItem('terminal-height');
    return saved ? parseInt(saved, 10) : 200;
  });
  const [isResizing, setIsResizing] = useState(false);
  const terminalRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef(0);
  const startHeightRef = useRef(0);

  // Save height to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('terminal-height', height.toString());
  }, [height]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    startYRef.current = e.clientY;
    startHeightRef.current = height;
    e.preventDefault();
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const deltaY = startYRef.current - e.clientY;
      const newHeight = Math.max(100, Math.min(window.innerHeight * 0.5, startHeightRef.current + deltaY));
      
      setHeight(newHeight);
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
  }, [isResizing, height]);

  return (
    <div 
      ref={terminalRef}
      className="resizable-terminal"
      style={{ height: `${height}px` }}
    >
      <div
        className="terminal-resize-handle"
        onMouseDown={handleMouseDown}
      />
      <IntegratedTerminal workingDirectory={workingDirectory} />
    </div>
  );
}

import { useRef, useEffect, useState, useCallback } from 'react';
import type { GameObject, Asset } from '../App';

interface SceneEditorProps {
  objects: GameObject[];
  onObjectsChange: (objects: GameObject[]) => void;
  selectedObject: GameObject | null;
  onObjectSelect: (object: GameObject | null) => void;
  assets: Asset[];
  canvasSize?: { width: number; height: number };
}

interface ViewportState {
  zoom: number;
  panX: number;
  panY: number;
}

export function SceneEditor({ 
  objects, 
  onObjectsChange, 
  selectedObject, 
  onObjectSelect,
  assets,
  canvasSize = { width: 800, height: 600 }
}: SceneEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [viewport, setViewport] = useState<ViewportState>({
    zoom: 1,
    panX: 0,
    panY: 0
  });
  
  // Mobile device detection
  const isMobile = window.innerWidth <= 768;
  const targetAspectRatio = isMobile ? (9/16) : (16/9); // Portrait for mobile, landscape for desktop

  const drawGrid = useCallback((ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    const gridSize = 20 * viewport.zoom;
    const offsetX = (viewport.panX % gridSize + gridSize) % gridSize;
    const offsetY = (viewport.panY % gridSize + gridSize) % gridSize;
    
    ctx.strokeStyle = viewport.zoom > 0.5 ? '#404040' : '#303030';
    ctx.lineWidth = 1;
    
    // Draw vertical lines
    for (let x = offsetX; x <= canvas.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    
    // Draw horizontal lines
    for (let y = offsetY; y <= canvas.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    
    // Draw origin lines
    const originX = viewport.panX;
    const originY = viewport.panY;
    
    if (originX >= 0 && originX <= canvas.width) {
      ctx.strokeStyle = '#666666';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(originX, 0);
      ctx.lineTo(originX, canvas.height);
      ctx.stroke();
    }
    
    if (originY >= 0 && originY <= canvas.height) {
      ctx.strokeStyle = '#666666';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, originY);
      ctx.lineTo(canvas.width, originY);
      ctx.stroke();
    }
  }, [viewport]);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Save context for transformations
    ctx.save();
    
    // Apply zoom and pan transformations
    ctx.scale(viewport.zoom, viewport.zoom);
    ctx.translate(viewport.panX / viewport.zoom, viewport.panY / viewport.zoom);

    // Draw grid
    drawGrid(ctx, canvas);

    // Draw objects
    objects.forEach((obj) => {
      const asset = assets.find(a => a.id === obj.assetId);
      
      if (asset && asset.type === 'image') {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, obj.x, obj.y, obj.width, obj.height);
          
          // Draw selection outline
          if (selectedObject?.id === obj.id) {
            ctx.strokeStyle = '#007acc';
            ctx.lineWidth = 2;
            ctx.strokeRect(obj.x - 1, obj.y - 1, obj.width + 2, obj.height + 2);
          }
        };
        img.src = asset.path;
      } else {
        // Draw objects
        ctx.fillStyle = selectedObject?.id === obj.id ? '#4CAF50' : '#2196F3';
        ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
        
        // Draw object name
        ctx.fillStyle = '#ffffff';
        ctx.font = `${12 / viewport.zoom}px Arial`;
        ctx.fillText(obj.name, obj.x + 5, obj.y + 15);
        
        // Draw selection border
        if (selectedObject?.id === obj.id) {
          ctx.strokeStyle = '#4CAF50';
          ctx.lineWidth = 2 / viewport.zoom;
          ctx.strokeRect(obj.x - 2, obj.y - 2, obj.width + 4, obj.height + 4);
        }
      }
    });
    
    // Restore context
    ctx.restore();
  }, [objects, selectedObject, viewport, drawGrid]);

  const screenToWorld = useCallback((screenX: number, screenY: number) => {
    return {
      x: (screenX - viewport.panX) / viewport.zoom,
      y: (screenY - viewport.panY) / viewport.zoom
    };
  }, [viewport]);
  
  const handleMouseDown = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const screenX = event.clientX - rect.left;
    const screenY = event.clientY - rect.top;
    const worldPos = screenToWorld(screenX, screenY);
    
    setMousePos({ x: screenX, y: screenY });

    // Check if middle mouse or space+click for panning
    if (event.button === 1 || (event.button === 0 && event.ctrlKey)) {
      setIsPanning(true);
      return;
    }

    // Find clicked object (reverse order to get top object)
    const clickedObject = [...objects].reverse().find(obj => 
      worldPos.x >= obj.x && worldPos.x <= obj.x + obj.width &&
      worldPos.y >= obj.y && worldPos.y <= obj.y + obj.height
    );

    if (clickedObject) {
      onObjectSelect(clickedObject);
      setIsDragging(true);
      setDragOffset({
        x: worldPos.x - clickedObject.x,
        y: worldPos.y - clickedObject.y
      });
    } else {
      onObjectSelect(null);
    }
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const screenX = event.clientX - rect.left;
    const screenY = event.clientY - rect.top;
    const worldPos = screenToWorld(screenX, screenY);
    
    const deltaX = screenX - mousePos.x;
    const deltaY = screenY - mousePos.y;
    
    if (isPanning) {
      setViewport(prev => ({
        ...prev,
        panX: prev.panX + deltaX,
        panY: prev.panY + deltaY
      }));
      setMousePos({ x: screenX, y: screenY });
      return;
    }
    
    if (isDragging && selectedObject) {
      const newX = worldPos.x - dragOffset.x;
      const newY = worldPos.y - dragOffset.y;

      const updatedObjects = objects.map(obj =>
        obj.id === selectedObject.id
          ? { ...obj, x: newX, y: newY }
          : obj
      );

      onObjectsChange(updatedObjects);
    }
    
    setMousePos({ x: screenX, y: screenY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsPanning(false);
  };
  
  const handleWheel = (event: React.WheelEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;
    
    const zoomFactor = event.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.1, Math.min(5, viewport.zoom * zoomFactor));
    
    // Zoom towards mouse position
    const zoomRatio = newZoom / viewport.zoom;
    const newPanX = mouseX - (mouseX - viewport.panX) * zoomRatio;
    const newPanY = mouseY - (mouseY - viewport.panY) * zoomRatio;
    
    setViewport({
      zoom: newZoom,
      panX: newPanX,
      panY: newPanY
    });
  };
  
  const resetView = () => {
    setViewport({ zoom: 1, panX: 0, panY: 0 });
  };

  const handleDrop = (event: React.DragEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Get dragged asset data
    const assetId = event.dataTransfer.getData('text/plain');
    const asset = assets.find(a => a.id === assetId);
    
    if (asset) {
      const newObject: GameObject = {
        id: `obj_${Date.now()}`,
        name: asset.name.replace(/\.[^/.]+$/, ''), // Remove file extension
        x,
        y,
        width: asset.width || 64,
        height: asset.height || 64,
        type: asset.type === 'image' || asset.type === 'spritesheet' ? 'sprite' : 'ui',
        assetId: asset.id
      };

      onObjectsChange([...objects, newObject]);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLCanvasElement>) => {
    event.preventDefault();
  };

  return (
    <div className="scene-editor" style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* Coordinate display */}
      <div style={{
        position: 'absolute',
        top: 10,
        left: 10,
        background: 'rgba(0,0,0,0.8)',
        color: '#ffffff',
        padding: '4px 8px',
        borderRadius: '4px',
        fontSize: '12px',
        zIndex: 10,
        fontFamily: 'monospace'
      }}>
        X: {Math.round(screenToWorld(mousePos.x, mousePos.y).x)} Y: {Math.round(screenToWorld(mousePos.x, mousePos.y).y)} | Zoom: {Math.round(viewport.zoom * 100)}%
      </div>
      
      {/* View controls */}
      <div style={{
        position: 'absolute',
        top: 10,
        right: 10,
        display: 'flex',
        gap: '4px',
        zIndex: 10
      }}>
        <button 
          onClick={resetView}
          style={{
            background: '#404040',
            border: 'none',
            color: '#ffffff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px',
            cursor: 'pointer'
          }}
        >
          Reset View
        </button>
        <button 
          onClick={() => setViewport(prev => ({ ...prev, zoom: Math.min(5, prev.zoom * 1.2) }))}
          style={{
            background: '#404040',
            border: 'none',
            color: '#ffffff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px',
            cursor: 'pointer'
          }}
        >
          +
        </button>
        <button 
          onClick={() => setViewport(prev => ({ ...prev, zoom: Math.max(0.1, prev.zoom * 0.8) }))}
          style={{
            background: '#404040',
            border: 'none',
            color: '#ffffff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px',
            cursor: 'pointer'
          }}
        >
          -
        </button>
      </div>
      
      {/* Mobile orientation indicator */}
      {isMobile && (
        <div style={{
          position: 'absolute',
          bottom: 10,
          left: 10,
          background: 'rgba(0,0,0,0.8)',
          color: '#ffffff',
          padding: '4px 8px',
          borderRadius: '4px',
          fontSize: '10px',
          zIndex: 10
        }}>
          📱 {window.innerHeight > window.innerWidth ? 'Portrait' : 'Landscape'} Mode
        </div>
      )}
      
      <canvas
        ref={canvasRef}
        width={canvasSize.width}
        height={canvasSize.height}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        style={{
          border: '1px solid #404040',
          background: '#1e1e1e',
          cursor: isPanning ? 'grabbing' : isDragging ? 'grabbing' : 'grab',
          width: '100%',
          height: '100%',
          display: 'block'
        }}
      />
      
      {/* Help text */}
      <div style={{
        position: 'absolute',
        bottom: 10,
        right: 10,
        background: 'rgba(0,0,0,0.8)',
        color: '#cccccc',
        padding: '4px 8px',
        borderRadius: '4px',
        fontSize: '10px',
        zIndex: 10,
        maxWidth: '200px',
        textAlign: 'right'
      }}>
        Scroll: Zoom | Ctrl+Click: Pan | Click: Select
      </div>
    </div>
  );
}

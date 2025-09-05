import { useEffect, useRef, useState } from "react";
import {
  GameEngine,
  GameObject as GameSupportObject,
  Vector2D,
} from "expo-game-support";
import type { GameObject } from "../App";

interface GameEngineProps {
  objects: GameObject[];
  canvasSize: { width: number; height: number };
  isPlaying: boolean;
  onObjectsUpdate?: (objects: GameObject[]) => void;
}

export function GameEngineComponent({
  objects,
  canvasSize,
  isPlaying,
  onObjectsUpdate,
}: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [fps, setFps] = useState(0);

  // Simple canvas-based rendering for now
  const renderObjects = (ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, canvasSize.width, canvasSize.height);

    objects.forEach((obj) => {
      ctx.fillStyle = "#007acc";
      ctx.fillRect(obj.x, obj.y, obj.width || 50, obj.height || 50);

      // Draw object name
      ctx.fillStyle = "#ffffff";
      ctx.font = "12px Arial";
      ctx.fillText(obj.name, obj.x, obj.y - 5);
    });
  };

  // Initialize canvas rendering
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Create basic game engine config
    const engine = new GameEngine({
      gravity: new Vector2D(0, 9.81),
      gameLoop: {
        targetFPS: 60,
        maxDeltaTime: 1 / 30,
        enableFixedTimeStep: false,
      },
      width: canvasSize.width,
      height: canvasSize.height,
    });

    engineRef.current = engine;
    engine.initialize();

    // Add game objects to engine
    objects.forEach((obj) => {
      const gameObj = new GameSupportObject({
        id: obj.id,
        position: new Vector2D(obj.x, obj.y),
        size: new Vector2D(obj.width || 50, obj.height || 50),
      });
      engine.addGameObject(gameObj);
    });

    return () => {
      engine.destroy();
    };
  }, []);

  // Update objects when they change
  useEffect(() => {
    if (!engineRef.current) return;

    // Remove all existing objects
    const currentObjects = engineRef.current.getAllGameObjects();
    currentObjects.forEach((obj) => {
      engineRef.current!.removeGameObject(obj.id);
    });

    // Add updated objects
    objects.forEach((obj) => {
      const gameObj = new GameSupportObject({
        id: obj.id,
        position: new Vector2D(obj.x, obj.y),
        size: new Vector2D(obj.width || 50, obj.height || 50),
      });
      engineRef.current!.addGameObject(gameObj);
    });
  }, [objects]);

  // Rendering loop
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let lastTime = performance.now();
    let frameCount = 0;

    const animate = (currentTime: number) => {
      const deltaTime = (currentTime - lastTime) / 1000;
      lastTime = currentTime;

      // Update FPS counter
      frameCount++;
      if (frameCount % 60 === 0) {
        setFps(Math.round(1 / deltaTime));
      }

      // Render objects
      renderObjects(ctx);

      if (isPlaying && engineRef.current) {
        // Update physics and get updated positions
        const updatedObjects = engineRef.current.getAllGameObjects();

        if (onObjectsUpdate && updatedObjects.length > 0) {
          const convertedObjects: GameObject[] = updatedObjects.map((obj) => ({
            id: obj.id,
            name: obj.id,
            type: "sprite",
            x: obj.position.x,
            y: obj.position.y,
            width: obj.size.x,
            height: obj.size.y,
          }));
          onObjectsUpdate(convertedObjects);
        }
      }

      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [objects, canvasSize, isPlaying, onObjectsUpdate]);

  return (
    <div className="game-engine-container">
      <canvas
        ref={canvasRef}
        width={canvasSize.width}
        height={canvasSize.height}
        style={{
          border: "1px solid #404040",
          background: "#1a1a1a",
          display: "block",
        }}
      />
      <div className="game-stats">
        <span>FPS: {fps}</span>
        <span>Objects: {objects.length}</span>
        <span>Engine: {isPlaying ? "Running" : "Paused"}</span>
      </div>
    </div>
  );
}

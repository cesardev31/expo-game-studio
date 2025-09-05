import { useState, useCallback, useRef } from 'react';
import type { GameObject } from '../App';

interface GameState {
  objects: GameObject[];
  selectedObjectId: string | null;
  isPlaying: boolean;
  isPaused: boolean;
  currentFrame: number;
  deltaTime: number;
}

interface GameStateHistory {
  states: GameState[];
  currentIndex: number;
  maxHistory: number;
}

export function useGameState() {
  const [gameState, setGameState] = useState<GameState>({
    objects: [],
    selectedObjectId: null,
    isPlaying: false,
    isPaused: false,
    currentFrame: 0,
    deltaTime: 0
  });

  const [history, setHistory] = useState<GameStateHistory>({
    states: [],
    currentIndex: -1,
    maxHistory: 50
  });

  const lastFrameTimeRef = useRef<number>(0);
  const animationFrameRef = useRef<number>();

  // Save state to history for undo/redo
  const saveStateToHistory = useCallback((state: GameState) => {
    setHistory(prev => {
      const newStates = prev.states.slice(0, prev.currentIndex + 1);
      newStates.push(JSON.parse(JSON.stringify(state)));
      
      if (newStates.length > prev.maxHistory) {
        newStates.shift();
      }
      
      return {
        ...prev,
        states: newStates,
        currentIndex: newStates.length - 1
      };
    });
  }, []);

  // Update objects
  const updateObjects = useCallback((objects: GameObject[]) => {
    const newState = { ...gameState, objects };
    setGameState(newState);
    if (!gameState.isPlaying) {
      saveStateToHistory(newState);
    }
  }, [gameState, saveStateToHistory]);

  // Select object
  const selectObject = useCallback((objectId: string | null) => {
    setGameState(prev => ({ ...prev, selectedObjectId: objectId }));
  }, []);

  // Add object
  const addObject = useCallback((object: GameObject) => {
    const newObjects = [...gameState.objects, object];
    updateObjects(newObjects);
  }, [gameState.objects, updateObjects]);

  // Remove object
  const removeObject = useCallback((objectId: string) => {
    const newObjects = gameState.objects.filter(obj => obj.id !== objectId);
    updateObjects(newObjects);
    if (gameState.selectedObjectId === objectId) {
      selectObject(null);
    }
  }, [gameState.objects, gameState.selectedObjectId, updateObjects, selectObject]);

  // Update single object
  const updateObject = useCallback((objectId: string, updates: Partial<GameObject>) => {
    const newObjects = gameState.objects.map(obj =>
      obj.id === objectId ? { ...obj, ...updates } : obj
    );
    updateObjects(newObjects);
  }, [gameState.objects, updateObjects]);

  // Duplicate object
  const duplicateObject = useCallback((objectId: string) => {
    const originalObject = gameState.objects.find(obj => obj.id === objectId);
    if (originalObject) {
      const duplicatedObject: GameObject = {
        ...originalObject,
        id: `${originalObject.id}_copy_${Date.now()}`,
        name: `${originalObject.name} Copy`,
        x: originalObject.x + 20,
        y: originalObject.y + 20
      };
      addObject(duplicatedObject);
    }
  }, [gameState.objects, addObject]);

  // Undo
  const undo = useCallback(() => {
    if (history.currentIndex > 0) {
      const newIndex = history.currentIndex - 1;
      const previousState = history.states[newIndex];
      setGameState(previousState);
      setHistory(prev => ({ ...prev, currentIndex: newIndex }));
    }
  }, [history]);

  // Redo
  const redo = useCallback(() => {
    if (history.currentIndex < history.states.length - 1) {
      const newIndex = history.currentIndex + 1;
      const nextState = history.states[newIndex];
      setGameState(nextState);
      setHistory(prev => ({ ...prev, currentIndex: newIndex }));
    }
  }, [history]);

  // Game loop functions
  const gameLoop = useCallback((timestamp: number) => {
    if (!gameState.isPlaying || gameState.isPaused) return;

    const deltaTime = timestamp - lastFrameTimeRef.current;
    lastFrameTimeRef.current = timestamp;

    setGameState(prev => ({
      ...prev,
      currentFrame: prev.currentFrame + 1,
      deltaTime: deltaTime / 1000 // Convert to seconds
    }));

    // Update object positions, animations, etc.
    // This is where game logic would run

    animationFrameRef.current = requestAnimationFrame(gameLoop);
  }, [gameState.isPlaying, gameState.isPaused]);

  // Play game
  const play = useCallback(() => {
    setGameState(prev => ({ ...prev, isPlaying: true, isPaused: false }));
    lastFrameTimeRef.current = performance.now();
    animationFrameRef.current = requestAnimationFrame(gameLoop);
  }, [gameLoop]);

  // Pause game
  const pause = useCallback(() => {
    setGameState(prev => ({ ...prev, isPaused: true }));
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
  }, []);

  // Stop game
  const stop = useCallback(() => {
    setGameState(prev => ({ 
      ...prev, 
      isPlaying: false, 
      isPaused: false, 
      currentFrame: 0,
      deltaTime: 0
    }));
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
  }, []);

  // Reset game state
  const reset = useCallback(() => {
    stop();
    if (history.states.length > 0) {
      const initialState = history.states[0];
      setGameState(initialState);
      setHistory(prev => ({ ...prev, currentIndex: 0 }));
    }
  }, [stop, history.states]);

  // Get selected object
  const selectedObject = gameState.objects.find(obj => obj.id === gameState.selectedObjectId) || null;

  // Check if can undo/redo
  const canUndo = history.currentIndex > 0;
  const canRedo = history.currentIndex < history.states.length - 1;

  return {
    // State
    gameState,
    selectedObject,
    canUndo,
    canRedo,
    
    // Object management
    updateObjects,
    selectObject,
    addObject,
    removeObject,
    updateObject,
    duplicateObject,
    
    // History
    undo,
    redo,
    
    // Game control
    play,
    pause,
    stop,
    reset
  };
}

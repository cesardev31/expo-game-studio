import type { GameObject, Asset } from '../App';

export interface GameProject {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  lastModified: Date;
  path?: string; // File path for persistence
  scenes: {
    [sceneName: string]: {
      objects: GameObject[];
      background?: string;
      music?: string;
    };
  };
  assets: Asset[];
  settings: {
    canvasWidth: number;
    canvasHeight: number;
    gravity: { x: number; y: number };
    targetFPS: number;
  };
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  initialObjects?: GameObject[];
  initialAssets?: Asset[];
  settings?: Partial<GameProject['settings']>;
}

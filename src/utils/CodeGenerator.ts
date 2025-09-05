import type { GameObject, Asset } from '../App';

export interface GameProject {
  name: string;
  scenes: {
    [sceneName: string]: {
      objects: GameObject[];
      background?: string;
      music?: string;
    };
  };
  assets: Asset[];
}

export class CodeGenerator {
  static generateReactNativeProject(project: GameProject): { [filename: string]: string } {
    const files: { [filename: string]: string } = {};

    // Generate package.json
    files['package.json'] = this.generatePackageJson(project);
    
    // Generate App.tsx
    files['App.tsx'] = this.generateAppTsx(project);
    
    // Generate asset manifest
    files['assets/manifest.ts'] = this.generateAssetManifest(project);
    
    // Generate scene configurations
    Object.keys(project.scenes).forEach(sceneName => {
      files[`scenes/${sceneName}.ts`] = this.generateScene(sceneName, project.scenes[sceneName]);
    });

    return files;
  }

  private static generatePackageJson(project: GameProject): string {
    return JSON.stringify({
      name: project.name.toLowerCase().replace(/\s+/g, '-'),
      version: '1.0.0',
      main: 'node_modules/expo/AppEntry.js',
      scripts: {
        start: 'expo start',
        android: 'expo start --android',
        ios: 'expo start --ios',
        web: 'expo start --web'
      },
      dependencies: {
        expo: '~51.0.0',
        'react': '18.2.0',
        'react-native': '0.74.5',
        'expo-game-support': '^0.0.17',
        'expo-asset': '^10.0.0',
        'expo-av': '^14.0.0',
        'expo-gl': '^13.0.0'
      },
      devDependencies: {
        '@babel/core': '^7.20.0'
      }
    }, null, 2);
  }

  private static generateAppTsx(project: GameProject): string {
    const firstScene = Object.keys(project.scenes)[0] || 'main';
    
    return `import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { GLView } from 'expo-gl';
import { GameEngine, GLRenderer, SpriteAnimator } from 'expo-game-support';
import { assetManifest } from './assets/manifest';
import { ${firstScene}Scene } from './scenes/${firstScene}';

export default function App() {
  const engineRef = useRef<GameEngine>();
  const rendererRef = useRef<GLRenderer>();

  const handleContextCreate = async (gl: WebGLRenderingContext) => {
    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    
    // Initialize renderer
    const renderer = new GLRenderer(gl, width, height);
    rendererRef.current = renderer;
    
    // Initialize game engine
    const engine = new GameEngine({
      width,
      height,
      gravity: { x: 0, y: 981 },
      gameLoop: { targetFPS: 60, maxDeltaTime: 0.016, enableFixedTimeStep: true }
    });
    engineRef.current = engine;
    
    // Load assets
    await engine.loadAssets(assetManifest);
    
    // Load scene
    ${firstScene}Scene.setup(engine, renderer);
    
    // Start game loop
    engine.start();
  };

  return (
    <View style={styles.container}>
      <GLView
        style={styles.glView}
        onContextCreate={handleContextCreate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  glView: {
    flex: 1,
  },
});`;
  }

  private static generateAssetManifest(project: GameProject): string {
    const images = project.assets.filter(a => a.type === 'image' || a.type === 'spritesheet');
    const sounds = project.assets.filter(a => a.type === 'sound' || a.type === 'music');

    return `import type { AssetManifest } from 'expo-game-support';

export const assetManifest: AssetManifest = {
  images: [
${images.map(asset => `    {
      id: '${asset.id}',
      type: '${asset.type}',
      source: require('../assets/images/${asset.name}'),
      ${asset.width ? `width: ${asset.width},` : ''}
      ${asset.height ? `height: ${asset.height},` : ''}
    }`).join(',\n')}
  ],
  sounds: [
${sounds.map(asset => `    {
      id: '${asset.id}',
      type: '${asset.type}',
      source: require('../assets/sounds/${asset.name}'),
      ${asset.type === 'music' ? 'loop: true,' : ''}
    }`).join(',\n')}
  ]
};`;
  }

  private static generateScene(sceneName: string, scene: { objects: GameObject[]; background?: string; music?: string }): string {
    return `import type { GameEngine, GLRenderer } from 'expo-game-support';

export class ${sceneName}Scene {
  static setup(engine: GameEngine, renderer: GLRenderer) {
    // Scene objects
${scene.objects.map(obj => `    const ${obj.id} = {
      id: '${obj.id}',
      name: '${obj.name}',
      x: ${obj.x},
      y: ${obj.y},
      width: ${obj.width},
      height: ${obj.height},
      type: '${obj.type}',
      ${obj.assetId ? `assetId: '${obj.assetId}',` : ''}
    };`).join('\n')}

    // Game loop
    engine.onUpdate((deltaTime) => {
      renderer.beginFrame([0.2, 0.3, 0.4, 1.0]);
      
${scene.objects.map(obj => `      // Render ${obj.name}
      ${obj.assetId ? `const ${obj.id}Texture = engine.assets.getTexture('${obj.assetId}');
      if (${obj.id}Texture) {
        renderer.drawSprite('${obj.assetId}', 
          { x: 0, y: 0, width: ${obj.width}, height: ${obj.height} },
          { x: ${obj.x}, y: ${obj.y}, width: ${obj.width}, height: ${obj.height} }
        );
      }` : `// TODO: Render ${obj.name} (no asset assigned)`}
`).join('\n')}
      
      renderer.endFrame();
    });

    ${scene.music ? `// Play background music
    engine.assets.playMusic('${scene.music}', { loop: true, volume: 0.6 });` : ''}
  }
}`;
  }
}

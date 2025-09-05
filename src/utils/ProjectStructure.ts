import { invoke } from '@tauri-apps/api/core';

export interface ProjectStructure {
  name: string;
  scenes: string[];
  components: string[];
  scripts: string[];
  assets: {
    images: string[];
    sounds: string[];
    fonts: string[];
  };
}

export class ProjectStructureReader {
  static async readProjectStructure(projectPath: string): Promise<ProjectStructure | null> {
    try {
      if (!projectPath) return null;
      
      // Extract directory from project file path
      const projectDir = projectPath.replace('/game-project.json', '');
      
      const structure = await invoke<ProjectStructure>('read_project_structure', { 
        projectPath: projectDir 
      });
      
      return structure;
    } catch (error) {
      console.error('Failed to read project structure:', error);
      return null;
    }
  }
}

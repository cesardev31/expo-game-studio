import { useState, useCallback, useRef, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { GameProject, ProjectTemplate } from '../types/Project';
import type { GameObject, Asset } from '../App';
import { TauriFileSystem } from '../utils/TauriFileSystem';

const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'platformer',
    name: 'Platformer Game',
    description: 'Side-scrolling platform game with physics',
    icon: '🏃',
    initialObjects: [
      {
        id: 'player',
        name: 'Player',
        x: 100,
        y: 400,
        width: 32,
        height: 32,
        type: 'sprite'
      },
      {
        id: 'ground',
        name: 'Ground',
        x: 0,
        y: 550,
        width: 800,
        height: 50,
        type: 'physics'
      }
    ],
    initialAssets: [],
    settings: {
      gravity: { x: 0, y: 981 }
    }
  },
  {
    id: 'puzzle',
    name: 'Puzzle Game',
    description: 'Logic-based puzzle game',
    icon: '🧩',
    initialObjects: [
      {
        id: 'tile1',
        name: 'Tile',
        x: 200,
        y: 200,
        width: 64,
        height: 64,
        type: 'sprite'
      }
    ],
    initialAssets: [],
    settings: {
      gravity: { x: 0, y: 0 }
    }
  },
  {
    id: 'shooter',
    name: 'Space Shooter',
    description: 'Top-down space shooter game',
    icon: '🚀',
    initialObjects: [
      {
        id: 'player',
        name: 'Spaceship',
        x: 375,
        y: 500,
        width: 50,
        height: 50,
        type: 'sprite'
      }
    ],
    initialAssets: [],
    settings: {
      gravity: { x: 0, y: 0 }
    }
  },
  {
    id: 'empty',
    name: 'Empty Project',
    description: 'Start from scratch',
    icon: '📄',
    initialObjects: [],
    initialAssets: [],
    settings: {
      canvasWidth: 800,
      canvasHeight: 600,
      gravity: { x: 0, y: 981 },
      targetFPS: 60
    }
  }
];

export function useProjectManager() {
  const [currentProject, setCurrentProject] = useState<GameProject | null>(null);
  const [currentProjectPath, setCurrentProjectPath] = useState<string>('');
  const [recentProjects, setRecentProjects] = useState<GameProject[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const autoSaveIntervalRef = useRef<number | null>(null);

  // Load persistent state on initialization
  useEffect(() => {
    const loadPersistedState = async () => {
      try {
        // Load last opened project
        const lastProjectPath = localStorage.getItem('expo-game-studio-last-project');
        if (lastProjectPath) {
          try {
            const projectData = await TauriFileSystem.loadProject(lastProjectPath);
            if (projectData) {
              const project = JSON.parse(projectData);
              project.path = lastProjectPath; // Ensure path is set
              setCurrentProject(project);
              setCurrentProjectPath(lastProjectPath);
            }
          } catch (error) {
            console.warn('Failed to load last project, removing from localStorage:', error);
            localStorage.removeItem('expo-game-studio-last-project');
          }
        }

        // Load recent projects
        const recentProjectsData = localStorage.getItem('expo-game-studio-recent');
        if (recentProjectsData) {
          const recentPaths = JSON.parse(recentProjectsData);
          const loadedProjects: GameProject[] = [];
          
          for (const path of recentPaths) {
            try {
              const projectData = await TauriFileSystem.loadProject(path);
              if (projectData) {
                const project = JSON.parse(projectData);
                project.path = path; // Store the path in the project
                loadedProjects.push(project);
              }
            } catch (error) {
              console.warn(`Failed to load recent project: ${path}`, error);
            }
          }
          
          setRecentProjects(loadedProjects);
        }
      } catch (error) {
        console.error('Failed to load persisted state:', error);
      }
    };

    loadPersistedState();
  }, []);

  const createProject = useCallback((name: string, templateId: string): GameProject => {
    const template = PROJECT_TEMPLATES.find(t => t.id === templateId);
    if (!template) {
      throw new Error(`Template ${templateId} not found`);
    }

    const project: GameProject = {
      id: `project_${Date.now()}`,
      name,
      description: template.description,
      createdAt: new Date(),
      lastModified: new Date(),
      scenes: {
        main: {
          objects: template.initialObjects || []
        }
      },
      assets: template.initialAssets || [],
      settings: {
        canvasWidth: 800,
        canvasHeight: 600,
        gravity: { x: 0, y: 981 },
        targetFPS: 60,
        ...template.settings
      }
    };

    setCurrentProject(project);
    saveToLocalStorage(project);
    return project;
  }, []);

  const saveProject = useCallback(async (): Promise<boolean> => {
    if (!currentProject) return false;

    try {
      let filePath = currentProject.path;
      
      // If no path exists, ask for save location
      if (!filePath) {
        const newPath = await TauriFileSystem.openSaveDialog();
        if (!newPath) return false;
        filePath = newPath;
      }

      const projectData = JSON.stringify(currentProject, null, 2);
      await TauriFileSystem.saveProject(filePath, projectData);
      
      // Update project path if it was newly set
      if (currentProject.path !== filePath) {
        const projectWithPath = { ...currentProject, path: filePath };
        setCurrentProject(projectWithPath);
        setCurrentProjectPath(filePath);
        
        // Update recent projects list
        const updatedRecentProjects = [projectWithPath, ...recentProjects.filter(p => p.path !== filePath)].slice(0, 5);
        setRecentProjects(updatedRecentProjects);
      }
      
      // Save as last opened project
      localStorage.setItem('expo-game-studio-last-project', filePath);
      setHasUnsavedChanges(false);
      
      return true;
    } catch (error) {
      console.error('Failed to save project:', error);
      return false;
    }
  }, [currentProject, recentProjects]);

  const loadProject = useCallback(async (filePath: string) => {
    try {
      const projectData = await TauriFileSystem.loadProject(filePath);
      if (projectData) {
        const project = JSON.parse(projectData);
        const projectWithPath = { ...project, path: filePath };
        setCurrentProject(projectWithPath);
        setCurrentProjectPath(filePath);
        
        // Add to recent projects (store paths for persistence)
        const recentPaths = [filePath, ...recentProjects.map(p => p.path).filter(p => p && p !== filePath)].slice(0, 5);
        localStorage.setItem('expo-game-studio-recent', JSON.stringify(recentPaths));
        
        // Update recent projects list with actual project data
        const updatedRecentProjects = [projectWithPath, ...recentProjects.filter(p => p.path !== filePath)].slice(0, 5);
        setRecentProjects(updatedRecentProjects);
        
        // Save as last opened project
        localStorage.setItem('expo-game-studio-last-project', filePath);
        
        return true;
      }
    } catch (error) {
      console.error('Failed to load project:', error);
      throw error;
    }
    return false;
  }, [recentProjects]);

  const updateProjectObjects = useCallback((objects: GameObject[]) => {
    if (!currentProject) return;
    
    const updatedProject = {
      ...currentProject,
      scenes: {
        ...currentProject.scenes,
        main: {
          ...currentProject.scenes.main,
          objects
        }
      },
      lastModified: new Date()
    };
    
    setCurrentProject(updatedProject);
    saveToLocalStorage(updatedProject);
  }, [currentProject]);

  const updateProjectAssets = useCallback((assets: Asset[]) => {
    if (!currentProject) return;
    
    const updatedProject = {
      ...currentProject,
      assets,
      lastModified: new Date()
    };
    
    setCurrentProject(updatedProject);
    saveToLocalStorage(updatedProject);
    setHasUnsavedChanges(true);
  }, [currentProject]);

  const autoSave = useCallback(async () => {
    if (!currentProject || !currentProjectPath) return;
    
    try {
      const projectData = JSON.stringify(currentProject, null, 2);
      await TauriFileSystem.saveProject(currentProjectPath, projectData);
    } catch (error) {
      console.error('Auto-save failed:', error);
    }
  }, [currentProject, currentProjectPath]);

  const enableAutoSave = useCallback(() => {
    if (autoSaveIntervalRef.current) return;
    
    autoSaveIntervalRef.current = setInterval(async () => {
      if (currentProject && hasUnsavedChanges && currentProjectPath) {
        try {
          const projectData = JSON.stringify(currentProject, null, 2);
          await invoke('save_project', { 
            projectData, 
            filePath: currentProjectPath 
          });
          setHasUnsavedChanges(false);
          console.log('Auto-saved project');
        } catch (error) {
          console.error('Auto-save failed:', error);
        }
      }
    }, 30000); // Auto-save every 30 seconds
  }, [currentProject, hasUnsavedChanges, currentProjectPath]);

  const disableAutoSave = useCallback(() => {
    if (autoSaveIntervalRef.current) {
      clearInterval(autoSaveIntervalRef.current);
      autoSaveIntervalRef.current = null;
    }
  }, []);

  return {
    currentProject,
    currentProjectPath,
    recentProjects,
    createProject,
    updateProjectObjects,
    updateProjectAssets,
    saveProject,
    loadProject,
    autoSave,
    enableAutoSave,
    disableAutoSave,
    setCurrentProject,
    setShowWelcome: () => setCurrentProject(null),
    templates: PROJECT_TEMPLATES
  };
}

function saveToLocalStorage(project: GameProject) {
  try {
    localStorage.setItem(`project_${project.id}`, JSON.stringify(project));
    
    // Update recent projects list
    const recentIds = JSON.parse(localStorage.getItem('recentProjects') || '[]');
    const updatedIds = [project.id, ...recentIds.filter((id: string) => id !== project.id)].slice(0, 5);
    localStorage.setItem('recentProjects', JSON.stringify(updatedIds));
  } catch (error) {
    console.error('Failed to save project to localStorage:', error);
  }
}


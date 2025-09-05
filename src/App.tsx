import { useState } from "react";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { Toolbar } from "./components/Toolbar";
import { AssetPanel } from './components/AssetPanel';
import { PropertiesPanel } from './components/PropertiesPanel';
import { ResizablePanel } from './components/ResizablePanel';
import { ResizableTerminal } from './components/ResizableTerminal';
import { SceneEditor } from './components/SceneEditor';
import { useProjectManager } from "./hooks/useProjectManager";
import { TauriFileSystem } from "./utils/TauriFileSystem";
import { invoke } from "@tauri-apps/api/core";
import "./App.css";

export interface GameObject {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  assetId?: string;
  type: "sprite" | "physics" | "ui";
}

export interface Asset {
  id: string;
  name: string;
  type: "image" | "spritesheet" | "sound" | "music";
  path: string;
  width?: number;
  height?: number;
}

function App() {
  const [selectedObject, setSelectedObject] = useState<GameObject | null>(null);
  const [showTerminal, setShowTerminal] = useState(() => {
    const saved = localStorage.getItem('terminal-visible');
    return saved ? JSON.parse(saved) : false;
  });
  const {
    currentProject,
    recentProjects,
    createProject,
    updateProjectObjects,
    updateProjectAssets,
    saveProject,
    loadProject,
    setCurrentProject,
    setShowWelcome
  } = useProjectManager();

  const handleCreateProject = async (
    projectName: string,
    template: string,
    directory: string
  ) => {
    try {
      // Create the Expo-compatible project structure
      await invoke("create_game_project_structure", {
        projectPath: directory,
        projectName: projectName,
        template: template,
      });

      // Create the project in our system
      const newProject = await createProject(projectName, template);
      setCurrentProject(newProject);
      setShowWelcome();

      // Show success message
      alert(
        `Project "${projectName}" created successfully at ${directory}/${projectName}`
      );
    } catch (error) {
      console.error("Failed to create project:", error);
      alert(`Failed to create project: ${error}`);
    }
  };

  const handleOpenProject = async () => {
    try {
      const filePath = await TauriFileSystem.openFileDialog();
      if (filePath) {
        const success = await loadProject(filePath);
        if (success) {
          // Project loaded successfully
        }
      }
    } catch (error) {
      console.error("Failed to open file dialog:", error);
      alert("Failed to open file dialog. Please try again.");
    }
  };

  const handleBackToHome = () => {
    setCurrentProject(null);
  };

  const handleSaveProject = async () => {
    await saveProject();
  };

  // Show welcome screen if no project is loaded
  if (!currentProject) {
    return (
      <WelcomeScreen
        onCreateProject={handleCreateProject}
        onOpenProject={handleOpenProject}
        recentProjects={recentProjects}
        onOpenRecentProject={loadProject}
      />
    );
  }

  return (
    <div className="app">
      <Toolbar
        objects={currentProject?.scenes?.main?.objects || []}
        assets={currentProject?.assets || []}
        projectName={currentProject?.name}
        onSaveProject={handleSaveProject}
        onToggleTerminal={() => {
          const newState = !showTerminal;
          setShowTerminal(newState);
          localStorage.setItem('terminal-visible', JSON.stringify(newState));
        }}
        showTerminal={showTerminal}
        onBackToHome={handleBackToHome}
      />
      <div className="main-content">
        <div className="editor-workspace">
          <ResizablePanel
            title="Assets"
            position="left"
            initialWidth={280}
            minWidth={200}
            maxWidth={400}
          >
            <AssetPanel
              assets={currentProject?.assets || []}
              onAssetsChange={updateProjectAssets}
              projectPath={currentProject?.path}
            />
          </ResizablePanel>

          <div className="editor-area">
            <div className="scene-editor-container">
              <SceneEditor
                objects={currentProject?.scenes?.main?.objects || []}
                assets={currentProject?.assets || []}
                selectedObject={selectedObject}
                onObjectSelect={setSelectedObject}
                onObjectsChange={(objects: GameObject[]) => updateProjectObjects(objects)}
              />
            </div>
          </div>

          <ResizablePanel
            title="Properties"
            position="right"
            initialWidth={280}
            minWidth={200}
            maxWidth={400}
          >
            <PropertiesPanel
              selectedObject={selectedObject}
              onObjectChange={(updatedObject) => {
                if (currentProject?.scenes?.main?.objects) {
                  const updatedObjects = currentProject.scenes.main.objects.map((obj: GameObject) =>
                    obj.id === updatedObject.id ? updatedObject : obj
                  );
                  updateProjectObjects(updatedObjects);
                }
              }}
            />
          </ResizablePanel>
        </div>

        {showTerminal && (
          <div className="terminal-container">
            <ResizableTerminal workingDirectory={currentProject?.path?.replace('/game-project.json', '') || '~'} />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;

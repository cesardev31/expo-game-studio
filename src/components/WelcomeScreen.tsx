import { useState } from 'react';
import { TauriFileSystem } from '../utils/TauriFileSystem';
import type { GameProject } from '../types/Project';

interface WelcomeScreenProps {
  onCreateProject: (projectName: string, template: string, directory: string) => void;
  onOpenProject: () => void;
  recentProjects?: GameProject[];
  onOpenRecentProject?: (projectPath: string) => void;
}

export function WelcomeScreen({ onCreateProject, onOpenProject, recentProjects = [], onOpenRecentProject }: WelcomeScreenProps) {
  const [projectName, setProjectName] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('platformer');
  const [selectedDirectory, setSelectedDirectory] = useState('');
  const [showNewProject, setShowNewProject] = useState(false);

  const templates = [
    {
      id: 'platformer',
      name: 'Platformer Game',
      description: 'Side-scrolling platform game with physics',
      icon: '🏃'
    },
    {
      id: 'puzzle',
      name: 'Puzzle Game',
      description: 'Logic-based puzzle game template',
      icon: '🧩'
    },
    {
      id: 'arcade',
      name: 'Arcade Game',
      description: 'Fast-paced arcade-style game',
      icon: '🕹️'
    },
    {
      id: 'empty',
      name: 'Empty Project',
      description: 'Start from scratch with no template',
      icon: '📄'
    }
  ];

  const handleSelectDirectory = async () => {
    const directory = await TauriFileSystem.selectDirectory();
    if (directory) {
      setSelectedDirectory(directory);
    }
  };

  const handleCreateProject = () => {
    if (projectName.trim() && projectName.length >= 3 && selectedDirectory) {
      onCreateProject(projectName.trim(), selectedTemplate, selectedDirectory);
      // Reset form after creation
      setProjectName('');
      setSelectedTemplate('platformer');
      setSelectedDirectory('');
      setShowNewProject(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && projectName.trim() && selectedDirectory) {
      handleCreateProject();
    }
  };

  if (showNewProject) {
    return (
      <div className="welcome-screen">
        <div className="welcome-container">
          <div className="welcome-header">
            <button 
              className="back-btn"
              onClick={() => setShowNewProject(false)}
            >
              ← Back
            </button>
            <h1>Create New Project</h1>
          </div>

          <div className="project-form">
            <div className="form-group">
              <label>Project Name</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="My Awesome Game"
                className="project-name-input"
                autoFocus
              />
              {projectName.trim() && projectName.length < 3 && (
                <div className="input-error">Project name must be at least 3 characters</div>
              )}
            </div>

            <div className="form-group">
              <label>Project Location</label>
              <div className="directory-selector">
                <input
                  type="text"
                  value={selectedDirectory}
                  placeholder="Select directory where to create the project"
                  className="directory-input"
                  readOnly
                />
                <button
                  type="button"
                  onClick={handleSelectDirectory}
                  className="browse-btn"
                >
                  Browse
                </button>
              </div>
              {!selectedDirectory && (
                <div className="input-hint">Choose where to create your project</div>
              )}
            </div>

            <div className="form-group">
              <label>Choose Template</label>
              <div className="templates-grid">
                {templates.map((template) => (
                  <div
                    key={template.id}
                    className={`template-card ${selectedTemplate === template.id ? 'selected' : ''}`}
                    onClick={() => setSelectedTemplate(template.id)}
                  >
                    <div className="template-icon">{template.icon}</div>
                    <h3>{template.name}</h3>
                    <p>{template.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-actions">
              <button 
                className="create-btn"
                onClick={handleCreateProject}
                disabled={!projectName.trim() || projectName.length < 3 || !selectedDirectory}
              >
                Create Project
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="welcome-screen">
      <div className="welcome-container">
        <div className="welcome-logo">
          <h1>🎮 Expo Game Studio</h1>
          <p>Visual game engine for mobile 2D games</p>
        </div>

        <div className="welcome-actions">
          <button 
            className="primary-action"
            onClick={() => setShowNewProject(true)}
          >
            <div className="action-icon">📝</div>
            <div className="action-content">
              <h3>Create New Project</h3>
              <p>Start building your game from templates or scratch</p>
            </div>
          </button>

          <button 
            className="secondary-action"
            onClick={onOpenProject}
          >
            <div className="action-icon">📂</div>
            <div className="action-content">
              <h3>Open Existing Project</h3>
              <p>Continue working on a saved project</p>
            </div>
          </button>
        </div>

        <div className="welcome-footer">
          <div className="recent-projects">
            <h3>Recent Projects</h3>
            {recentProjects.length > 0 ? (
              <div className="recent-projects-list">
                {recentProjects.map((project, index) => (
                  <div 
                    key={index}
                    className="recent-project-item"
                    onClick={() => onOpenRecentProject?.(project.path || '')}
                  >
                    <div className="project-icon">🗂️</div>
                    <div className="project-info">
                      <div className="project-name">{project.name}</div>
                      <div className="project-path">{project.path?.replace('/game-project.json', '') || 'Unknown path'}</div>
                      <div className="project-date">
                        {project.lastModified ? new Date(project.lastModified).toLocaleDateString() : 'Unknown date'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-recent-projects">
                <p>No recent projects</p>
                <p className="hint">Create a new project or open an existing one to get started</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

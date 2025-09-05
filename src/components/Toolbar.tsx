import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { GameObject, Asset } from '../App';
import { useProjectExport } from '../hooks/useProjectExport';
import { QRCodeModal } from './QRCodeModal';

interface ToolbarProps {
  objects: GameObject[];
  assets: Asset[];
  projectName?: string;
  onSaveProject: () => void;
  onToggleTerminal: () => void;
  showTerminal: boolean;
  onBackToHome: () => void;
}

export function Toolbar({ objects, assets, projectName, onSaveProject, onToggleTerminal, showTerminal, onBackToHome }: ToolbarProps) {
  const [currentTool, setCurrentTool] = useState<'select' | 'move' | 'sprite'>('select');
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const { exportProject, isExporting } = useProjectExport();

  const handleExport = async () => {
    try {
      await exportProject('MyGame', objects, assets);
      alert('Project exported successfully!');
    } catch (error) {
      alert('Export failed: ' + error);
    }
  };

  const handlePreview = async () => {
    if (!projectName) {
      alert('Please save your project first');
      return;
    }

    setIsPreviewLoading(true);
    try {
      // Start Expo development server
      await invoke('start_expo_dev_server', { 
        projectPath: `/tmp/expo-projects/${projectName}` 
      });
      
      // Get QR code for Expo Go
      const qrCode = await invoke('get_expo_qr_code', { 
        projectPath: `/tmp/expo-projects/${projectName}` 
      });
      
      setQrCodeData(qrCode as string);
    } catch (error) {
      console.error('Preview failed:', error);
      alert('Failed to start preview: ' + error);
    } finally {
      setIsPreviewLoading(false);
    }
  };


  const handleBuild = async () => {
    if (!projectName) {
      alert('Please save your project first');
      return;
    }

    const buildType = confirm('Choose build type:\nOK = Development Build\nCancel = Production Build');
    
    try {
      const result = await invoke('build_with_eas', { 
        projectPath: `/tmp/expo-projects/${projectName}`,
        buildType: buildType ? 'development' : 'production'
      });
      
      alert(`EAS Build started successfully!\nBuild ID: ${result}\nCheck your Expo dashboard for progress.`);
    } catch (error) {
      console.error('Build failed:', error);
      alert('Failed to start build: ' + error);
    }
  };

  return (
    <div className="toolbar">
      <div className="toolbar-section">
        <h3>{projectName ? `${projectName} - Expo Game Studio` : 'Expo Game Studio'}</h3>
      </div>
      
      <div className="toolbar-section">
        <button 
          className={`tool-btn ${currentTool === 'select' ? 'active' : ''}`}
          onClick={() => setCurrentTool('select')}
          title="Select Tool"
        >
          ↖
        </button>
        <button 
          className={`tool-btn ${currentTool === 'move' ? 'active' : ''}`}
          onClick={() => setCurrentTool('move')}
          title="Move Tool"
        >
          ✋
        </button>
        <button 
          className={`tool-btn ${currentTool === 'sprite' ? 'active' : ''}`}
          onClick={() => setCurrentTool('sprite')}
          title="Add Sprite"
        >
          🖼
        </button>
      </div>

      <div className="toolbar-section">
        <button onClick={onSaveProject} className="toolbar-button">
          💾 Save
        </button>
        <button onClick={onBackToHome} className="toolbar-button">
          🏠 Home
        </button>
        <button 
          className="tool-btn" 
          onClick={handleExport} 
          disabled={isExporting}
        >
          {isExporting ? 'Exporting...' : 'Export'}
        </button>
        <button 
          className={`tool-btn ${showTerminal ? 'active' : ''}`}
          onClick={onToggleTerminal}
          title="Toggle Terminal"
        >
          Terminal
        </button>
        <button 
          className="action-btn"
          onClick={handlePreview}
          disabled={isPreviewLoading}
          title="Preview in Expo Go"
        >
          {isPreviewLoading ? '⏳ Starting...' : '📱 Preview'}
        </button>
        <button 
          className="action-btn"
          onClick={handleBuild}
          title="Build with EAS"
        >
          🏗️ Build
        </button>
      </div>
      
      <QRCodeModal 
        qrCode={qrCodeData} 
        onClose={() => setQrCodeData(null)} 
      />
    </div>
  );
}

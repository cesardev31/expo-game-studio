import { useState } from 'react';
import { Asset } from '../App';
import { FileExplorer } from './FileExplorer';
import { FilePropertiesPanel } from './FilePropertiesPanel';
import { FileTreeItem } from '../utils/FileOperations';

interface AssetPanelProps {
  assets: Asset[];
  onAssetsChange: (assets: Asset[]) => void;
  projectPath?: string;
}

export function AssetPanel({ assets, onAssetsChange, projectPath }: AssetPanelProps) {
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [selectedFile, setSelectedFile] = useState<FileTreeItem | null>(null);
  const [activeTab, setActiveTab] = useState<'project' | 'assets'>('project');

  const handleAddAsset = () => {
    const newAsset: Asset = {
      id: `asset_${Date.now()}`,
      name: `New Asset ${assets.length + 1}`,
      type: 'image',
      path: '/placeholder.png',
      width: 64,
      height: 64
    };
    onAssetsChange([...assets, newAsset]);
  };

  const handleDeleteAsset = (assetId: string) => {
    onAssetsChange(assets.filter(asset => asset.id !== assetId));
    if (selectedAsset?.id === assetId) {
      setSelectedAsset(null);
    }
  };

  const handleRefresh = () => {
    // Trigger any necessary refreshes
    console.log('File explorer refreshed');
  };

  const renderAssetsList = () => (
    <div className="asset-list">
      {assets.map((asset: Asset) => (
        <div 
          key={asset.id}
          className={`asset-item ${selectedAsset?.id === asset.id ? 'selected' : ''}`}
          onClick={() => setSelectedAsset(asset)}
        >
          <div className="asset-preview">
            {asset.type === 'image' ? '🖼️' : '🎵'}
          </div>
          <div className="asset-info">
            <div className="asset-name">{asset.name}</div>
            <div className="asset-type">{asset.type}</div>
          </div>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteAsset(asset.id);
            }}
            className="delete-button"
          >
            ×
          </button>
        </div>
      ))}
      
      {assets.length === 0 && (
        <div className="empty-state">
          <p>No assets yet</p>
          <p>Click + to add your first asset</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="asset-panel">
      <div className="panel-header">
        <div className="panel-tabs">
          <button 
            className={`tab-button ${activeTab === 'project' ? 'active' : ''}`}
            onClick={() => setActiveTab('project')}
          >
            Project
          </button>
          <button 
            className={`tab-button ${activeTab === 'assets' ? 'active' : ''}`}
            onClick={() => setActiveTab('assets')}
          >
            Assets
          </button>
        </div>
        {activeTab === 'assets' && (
          <button onClick={handleAddAsset} className="add-button">+</button>
        )}
      </div>
      
      <div className="panel-content">
        {activeTab === 'project' ? (
          <div className="project-tab-content">
            <div className="file-explorer-section">
              <FileExplorer 
                projectPath={projectPath}
                onRefresh={() => {
                  // Refresh logic if needed
                }}
                onFileSelect={setSelectedFile}
              />
            </div>
            <div className="properties-section">
              <FilePropertiesPanel selectedFile={selectedFile} />
            </div>
          </div>
        ) : renderAssetsList()}
      </div>
    </div>
  );
}

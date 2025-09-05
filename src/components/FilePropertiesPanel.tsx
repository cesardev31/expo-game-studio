import { FileTreeItem } from '../utils/FileOperations';

interface FilePropertiesPanelProps {
  selectedFile: FileTreeItem | null;
}

export function FilePropertiesPanel({ selectedFile }: FilePropertiesPanelProps) {
  if (!selectedFile) {
    return (
      <div className="file-properties-panel">
        <div className="no-selection">
          <p>Select a file to view its properties</p>
        </div>
      </div>
    );
  }

  const getFileSize = async (path: string) => {
    // This would need a Tauri command to get file stats
    return 'Unknown';
  };

  const formatPath = (path: string) => {
    return path.replace(/\\/g, '/');
  };

  const getFileExtension = (filename: string) => {
    return filename.split('.').pop()?.toLowerCase() || 'No extension';
  };

  return (
    <div className="file-properties-panel">
      <div className="property-header">
        <div className="file-icon-large">
          {selectedFile.is_directory ? '🗂️' : '📄'}
        </div>
        <div className="file-name-large">{selectedFile.name}</div>
      </div>
      
      <div className="properties-list">
        <div className="property-item">
          <span className="property-label">Type:</span>
          <span className="property-value">
            {selectedFile.is_directory ? 'Folder' : 'File'}
          </span>
        </div>
        
        {!selectedFile.is_directory && (
          <div className="property-item">
            <span className="property-label">Extension:</span>
            <span className="property-value">
              {getFileExtension(selectedFile.name)}
            </span>
          </div>
        )}
        
        <div className="property-item">
          <span className="property-label">Path:</span>
          <span className="property-value path">
            {formatPath(selectedFile.path)}
          </span>
        </div>
        
        <div className="property-item">
          <span className="property-label">Size:</span>
          <span className="property-value">
            Calculating...
          </span>
        </div>
      </div>
      
      <div className="property-actions">
        <button className="property-action-btn">
          📋 Copy Path
        </button>
        <button className="property-action-btn">
          📂 Show in Explorer
        </button>
      </div>
    </div>
  );
}

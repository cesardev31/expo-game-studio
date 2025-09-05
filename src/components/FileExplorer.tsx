import { useState, useEffect, useRef } from 'react';
import { FileOperations, FileTreeItem } from '../utils/FileOperations';

interface FileExplorerProps {
  projectPath?: string;
  onRefresh?: () => void;
  onFileSelect?: (file: FileTreeItem) => void;
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  item: FileTreeItem | null;
  isRoot: boolean;
}

export function FileExplorer({ projectPath, onRefresh, onFileSelect }: FileExplorerProps) {
  const [fileTree, setFileTree] = useState<FileTreeItem[]>([]);
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    item: null,
    isRoot: false
  });
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const contextMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadFileTree();
  }, [projectPath]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(event.target as Node)) {
        setContextMenu(prev => ({ ...prev, visible: false }));
      }
    };

    if (contextMenu.visible) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [contextMenu.visible]);

  const loadFileTree = async () => {
    if (!projectPath) return;
    
    // Extract directory from project file path
    const projectDir = projectPath.replace('/game-project.json', '');
    const tree = await FileOperations.readDirectoryTree(projectDir);
    setFileTree(tree);
  };

  const toggleDirectory = (path: string) => {
    setExpandedDirs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  };

  const handleContextMenu = (event: React.MouseEvent, item: FileTreeItem | null, isRoot = false) => {
    event.preventDefault();
    setContextMenu({
      visible: true,
      x: event.clientX,
      y: event.clientY,
      item,
      isRoot
    });
  };

  const handleOpenFile = async (item: FileTreeItem) => {
    if (!item.is_directory) {
      const success = await FileOperations.openFileInEditor(item.path);
      if (!success) {
        alert('Failed to open file in editor');
      }
    }
  };

  const handleSelectFile = (item: FileTreeItem) => {
    if (!item.is_directory) {
      onFileSelect?.(item);
    }
  };

  const handleCreateFile = async () => {
    const basePath = contextMenu.item?.path || projectPath?.replace('/game-project.json', '') || '';
    const fileName = prompt('Enter file name:');
    if (!fileName) return;

    const filePath = `${basePath}/${fileName}`;
    const success = await FileOperations.createFile(filePath);
    if (success) {
      await loadFileTree();
      onRefresh?.();
    } else {
      alert('Failed to create file');
    }
    setContextMenu(prev => ({ ...prev, visible: false }));
  };

  const handleCreateFolder = async () => {
    const basePath = contextMenu.item?.path || projectPath?.replace('/game-project.json', '') || '';
    const folderName = prompt('Enter folder name:');
    if (!folderName) return;

    const folderPath = `${basePath}/${folderName}`;
    const success = await FileOperations.createDirectory(folderPath);
    if (success) {
      await loadFileTree();
      onRefresh?.();
    } else {
      alert('Failed to create folder');
    }
    setContextMenu(prev => ({ ...prev, visible: false }));
  };

  const handleDelete = async () => {
    if (!contextMenu.item) return;
    
    const confirmDelete = confirm(`Are you sure you want to delete "${contextMenu.item.name}"?`);
    if (!confirmDelete) return;

    const success = await FileOperations.deleteFile(contextMenu.item.path);
    if (success) {
      await loadFileTree();
      onRefresh?.();
    } else {
      alert('Failed to delete item');
    }
    setContextMenu(prev => ({ ...prev, visible: false }));
  };

  const handleRename = () => {
    if (!contextMenu.item) return;
    
    setEditingItem(contextMenu.item.path);
    setEditingValue(contextMenu.item.name);
    setContextMenu(prev => ({ ...prev, visible: false }));
  };

  const handleRenameSubmit = async (item: FileTreeItem) => {
    if (!editingValue.trim()) return;

    const newPath = item.path.replace(item.name, editingValue);
    const success = await FileOperations.renameFile(item.path, newPath);
    
    if (success) {
      await loadFileTree();
      onRefresh?.();
    } else {
      alert('Failed to rename item');
    }
    
    setEditingItem(null);
    setEditingValue('');
  };

  const handleKeyDown = (event: React.KeyboardEvent, item: FileTreeItem) => {
    if (event.key === 'Enter') {
      handleRenameSubmit(item);
    } else if (event.key === 'Escape') {
      setEditingItem(null);
      setEditingValue('');
    }
  };

  const renderFileTree = (items: FileTreeItem[], level = 0) => {
    return items.map((item) => (
      <div key={item.path} style={{ marginLeft: `${level * 16}px` }}>
        <div
          className="file-item"
          onContextMenu={(e) => handleContextMenu(e, item)}
          onClick={() => item.is_directory ? toggleDirectory(item.path) : handleSelectFile(item)}
          onDoubleClick={() => !item.is_directory && handleOpenFile(item)}
        >
          <span className="file-icon">
            {item.is_directory ? (
              expandedDirs.has(item.path) ? '📂' : '🗂️'
            ) : (
              FileOperations.getFileIcon(item.name, item.is_directory)
            )}
          </span>
          {editingItem === item.path ? (
            <input
              type="text"
              value={editingValue}
              onChange={(e) => setEditingValue(e.target.value)}
              onBlur={() => handleRenameSubmit(item)}
              onKeyDown={(e) => handleKeyDown(e, item)}
              autoFocus
              className="file-rename-input"
            />
          ) : (
            <span className="file-name">{item.name}</span>
          )}
        </div>
        {item.is_directory && item.children && expandedDirs.has(item.path) && (
          <div className="file-children">
            {renderFileTree(item.children, level + 1)}
          </div>
        )}
      </div>
    ));
  };

  if (!projectPath) {
    return (
      <div className="file-explorer-empty">
        <p>No project loaded</p>
      </div>
    );
  }

  return (
    <div className="file-explorer">
      <div 
        className="file-explorer-content"
        onContextMenu={(e) => handleContextMenu(e, null, true)}
      >
        {fileTree.length > 0 ? (
          renderFileTree(fileTree)
        ) : (
          <div className="file-explorer-empty">
            <p>No files found</p>
          </div>
        )}
      </div>

      {contextMenu.visible && (
        <div
          ref={contextMenuRef}
          className="context-menu"
          style={{
            position: 'fixed',
            left: contextMenu.x,
            top: contextMenu.y,
            zIndex: 1000
          }}
        >
          <div className="context-menu-item" onClick={handleCreateFile}>
            📄 New File
          </div>
          <div className="context-menu-item" onClick={handleCreateFolder}>
            🗂️ New Folder
          </div>
          {contextMenu.item && !contextMenu.isRoot && (
            <>
              <div className="context-menu-separator"></div>
              {!contextMenu.item.is_directory && (
                <div className="context-menu-item" onClick={() => handleOpenFile(contextMenu.item!)}>
                  🚀 Open in Editor
                </div>
              )}
              <div className="context-menu-item" onClick={handleRename}>
                ✏️ Rename
              </div>
              <div className="context-menu-item context-menu-danger" onClick={handleDelete}>
                🗑️ Delete
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

import { invoke } from '@tauri-apps/api/core';

export interface FileTreeItem {
  name: string;
  path: string;
  is_directory: boolean;
  children?: FileTreeItem[];
}

export class FileOperations {
  static async readDirectoryTree(dirPath: string): Promise<FileTreeItem[]> {
    try {
      return await invoke<FileTreeItem[]>('read_directory_tree', { dirPath });
    } catch (error) {
      console.error('Failed to read directory tree:', error);
      return [];
    }
  }

  static async createFile(filePath: string, content: string = ''): Promise<boolean> {
    try {
      await invoke('create_file', { filePath, content });
      return true;
    } catch (error) {
      console.error('Failed to create file:', error);
      return false;
    }
  }

  static async createDirectory(dirPath: string): Promise<boolean> {
    try {
      await invoke('create_directory', { dirPath });
      return true;
    } catch (error) {
      console.error('Failed to create directory:', error);
      return false;
    }
  }

  static async deleteFile(filePath: string): Promise<boolean> {
    try {
      await invoke('delete_file', { filePath });
      return true;
    } catch (error) {
      console.error('Failed to delete file:', error);
      return false;
    }
  }

  static async renameFile(oldPath: string, newPath: string): Promise<boolean> {
    try {
      await invoke('rename_file', { oldPath, newPath });
      return true;
    } catch (error) {
      console.error('Failed to rename file:', error);
      return false;
    }
  }

  static async openFileInEditor(filePath: string): Promise<boolean> {
    try {
      await invoke('open_file_in_editor', { filePath });
      return true;
    } catch (error) {
      console.error('Failed to open file in editor:', error);
      return false;
    }
  }

  static getFileIcon(fileName: string, isDirectory: boolean): string {
    if (isDirectory) {
      return '🗂️';
    }

    const extension = fileName.split('.').pop()?.toLowerCase();
    
    switch (extension) {
      case 'tsx':
      case 'jsx':
        return '⚛️';
      case 'ts':
        return '🔷';
      case 'js':
        return '🟡';
      case 'css':
      case 'scss':
      case 'sass':
        return '🎨';
      case 'html':
        return '🌐';
      case 'json':
        return '⚙️';
      case 'md':
        return '📖';
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'gif':
      case 'webp':
        return '🖼️';
      case 'svg':
        return '🎭';
      case 'mp3':
      case 'wav':
      case 'ogg':
      case 'm4a':
        return '🎵';
      case 'mp4':
      case 'avi':
      case 'mov':
        return '🎬';
      case 'ttf':
      case 'otf':
      case 'woff':
      case 'woff2':
        return '🔤';
      case 'pdf':
        return '📕';
      case 'zip':
      case 'rar':
      case '7z':
        return '📦';
      case 'exe':
      case 'app':
        return '⚡';
      case 'lock':
        return '🔒';
      case 'env':
        return '🔐';
      case 'gitignore':
        return '🚫';
      case 'yml':
      case 'yaml':
        return '⚙️';
      case 'toml':
        return '📋';
      case 'rs':
        return '🦀';
      case 'py':
        return '🐍';
      case 'java':
        return '☕';
      case 'cpp':
      case 'c':
        return '⚙️';
      case 'go':
        return '🐹';
      case 'php':
        return '🐘';
      case 'rb':
        return '💎';
      case 'swift':
        return '🦉';
      case 'kt':
        return '🎯';
      default:
        return '📄';
    }
  }
}

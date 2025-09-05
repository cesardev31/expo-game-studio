import { invoke } from '@tauri-apps/api/core';

export class TauriFileSystem {
  static async saveProject(path: string, content: string): Promise<void> {
    await invoke('save_project', { path, content });
  }

  static async loadProject(path: string): Promise<string> {
    return await invoke('load_project', { path });
  }

  static async openFileDialog(): Promise<string | null> {
    try {
      const result = await invoke<string | null>('open_file_dialog');
      return result;
    } catch (error) {
      console.error('Failed to open file dialog:', error);
      throw error;
    }
  }

  static async openSaveDialog(): Promise<string | null> {
    try {
      const result = await invoke<string | null>('save_file_dialog');
      return result;
    } catch (error) {
      console.error('Failed to open save dialog:', error);
      return null;
    }
  }

  static async selectDirectory(): Promise<string | null> {
    try {
      const result = await invoke<string | null>('select_directory_dialog');
      return result;
    } catch (error) {
      console.error('Failed to open directory dialog:', error);
      return null;
    }
  }
}

import { invoke } from '@tauri-apps/api/core';

export class ExpoIntegration {
  static async createExpoProject(projectPath: string, projectName: string): Promise<string> {
    try {
      return await invoke<string>('create_expo_project', {
        projectPath,
        projectName,
      });
    } catch (error) {
      throw new Error(`Failed to create Expo project: ${error}`);
    }
  }

  static async startDevServer(projectPath: string): Promise<string> {
    return await invoke('start_expo_dev_server', { projectPath });
  }

  static async getQRCode(projectPath: string): Promise<string> {
    return await invoke('get_expo_qr_code', { projectPath });
  }

  static async stopDevServer(pid: number): Promise<void> {
    await invoke('stop_expo_dev_server', { pid });
  }

  static async checkExpoAvailability(): Promise<boolean> {
    try {
      // Try to run expo --version
      await invoke('create_expo_project', { 
        projectPath: '/tmp', 
        projectName: 'test-check' 
      });
      return true;
    } catch {
      return false;
    }
  }

  // Helper method to export project and start live preview
  static async exportAndPreview(projectName: string, objects: any[], assets: any[]): Promise<string> {
    // TODO: Implement project data export to temporary Expo project
    console.log('Exporting project:', { projectName, objects, assets });
    
    // For now, just create a basic Expo project and start dev server
    const tempPath = `/tmp/expo-preview-${Date.now()}`;
    await this.createExpoProject(tempPath, projectName);
    return await this.startDevServer(tempPath);
  }

  // Helper methods for project workflow
  static async exportProjectAndStartPreview(
    projectData: any, 
    tempDir: string
  ): Promise<{ qrCode: string; devServerPid: string }> {
    try {
      // Create temporary Expo project
      const projectName = `temp-preview-${Date.now()}`;
      await this.createExpoProject(tempDir, projectName);
      
      // TODO: Copy generated game files to the Expo project
      // This would involve writing the generated React Native code
      
      // Start dev server
      const devServerResult = await this.startDevServer(`${tempDir}/${projectName}`);
      
      // Get QR code
      const qrCode = await this.getQRCode(`${tempDir}/${projectName}`);
      
      return {
        qrCode,
        devServerPid: devServerResult
      };
    } catch (error) {
      throw new Error(`Failed to start preview: ${error}`);
    }
  }
}

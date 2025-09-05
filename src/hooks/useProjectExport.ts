import { useState } from 'react';
import type { GameObject, Asset } from '../App';
import { CodeGenerator, type GameProject } from '../utils/CodeGenerator';

export function useProjectExport() {
  const [isExporting, setIsExporting] = useState(false);

  const exportProject = async (
    projectName: string,
    objects: GameObject[],
    assets: Asset[]
  ) => {
    setIsExporting(true);
    
    try {
      const project: GameProject = {
        name: projectName,
        scenes: {
          main: {
            objects,
            background: undefined,
            music: assets.find(a => a.type === 'music')?.id
          }
        },
        assets
      };

      const generatedFiles = CodeGenerator.generateReactNativeProject(project);
      
      // Create and download ZIP file
      await downloadProjectFiles(generatedFiles, projectName);
      
    } catch (error) {
      console.error('Export failed:', error);
      throw error;
    } finally {
      setIsExporting(false);
    }
  };

  return { exportProject, isExporting };
}

async function downloadProjectFiles(files: { [filename: string]: string }, projectName: string) {
  // For now, create individual downloads
  // In a real implementation, you'd create a ZIP file
  Object.entries(files).forEach(([filename, content]) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName}-${filename.replace('/', '-')}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });
}

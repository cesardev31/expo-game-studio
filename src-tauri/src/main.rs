// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::process::{Command, Stdio};
use std::path::Path;
use tauri::Manager;

#[tauri::command]
async fn save_project(path: String, content: String) -> Result<(), String> {
    fs::write(&path, content).map_err(|e| e.to_string())
}

#[tauri::command]
async fn load_project(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| e.to_string())
}

#[tauri::command]
async fn open_file_dialog(app_handle: tauri::AppHandle) -> Result<Option<String>, String> {
    use tauri_plugin_dialog::{DialogExt};
    
    let file_path = app_handle.dialog()
        .file()
        .add_filter("Game Project", &["json"])
        .blocking_pick_file();
    
    match file_path {
        Some(path) => Ok(Some(path.to_string())),
        None => Ok(None),
    }
}

#[tauri::command]
async fn save_file_dialog(app_handle: tauri::AppHandle) -> Result<Option<String>, String> {
    use tauri_plugin_dialog::{DialogExt};
    
    let file_path = app_handle.dialog()
        .file()
        .add_filter("Game Project", &["json"])
        .set_file_name("game-project.json")
        .blocking_save_file();
    
    match file_path {
        Some(path) => Ok(Some(path.to_string())),
        None => Ok(None),
    }
}

#[tauri::command]
async fn select_directory_dialog(app_handle: tauri::AppHandle) -> Result<Option<String>, String> {
    use tauri_plugin_dialog::{DialogExt};
    
    let dir_path = app_handle.dialog()
        .file()
        .blocking_pick_folder();
    
    match dir_path {
        Some(path) => Ok(Some(path.to_string())),
        None => Ok(None),
    }
}

#[tauri::command]
async fn create_expo_project(project_path: String, project_name: String) -> Result<String, String> {
    let output = Command::new("npx")
        .args(&["create-expo-app", &project_name, "--template", "blank-typescript"])
        .current_dir(&project_path)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output()
        .map_err(|e| format!("Failed to execute command: {}", e))?;

    if output.status.success() {
        Ok(String::from_utf8_lossy(&output.stdout).to_string())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

#[tauri::command]
async fn create_game_project_structure(
    project_path: String, 
    project_name: String, 
    template: String
) -> Result<String, String> {
    use std::path::Path;

    let full_path = Path::new(&project_path).join(&project_name);
    
    // Create main project directory
    fs::create_dir_all(&full_path)
        .map_err(|e| format!("Failed to create project directory: {}", e))?;

    // Create Expo project first
    let expo_output = Command::new("npx")
        .args(&["create-expo-app", ".", "--template", "blank-typescript"])
        .current_dir(&full_path)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output()
        .map_err(|e| format!("Failed to create Expo project: {}", e))?;

    if !expo_output.status.success() {
        return Err(format!("Expo project creation failed: {}", 
            String::from_utf8_lossy(&expo_output.stderr)));
    }

    // Create game-specific directories
    let game_dir = full_path.join("game");
    fs::create_dir_all(&game_dir)
        .map_err(|e| format!("Failed to create game directory: {}", e))?;

    fs::create_dir_all(game_dir.join("scenes"))
        .map_err(|e| format!("Failed to create scenes directory: {}", e))?;

    fs::create_dir_all(game_dir.join("assets"))
        .map_err(|e| format!("Failed to create assets directory: {}", e))?;

    fs::create_dir_all(game_dir.join("components"))
        .map_err(|e| format!("Failed to create components directory: {}", e))?;

    // Create game project file
    let project_data = format!(r#"{{
  "id": "{}",
  "name": "{}",
  "description": "Created with Expo Game Studio",
  "createdAt": "{}",
  "lastModified": "{}",
  "template": "{}",
  "scenes": {{
    "main": {{
      "objects": [],
      "background": null,
      "music": null
    }}
  }},
  "assets": [],
  "settings": {{
    "canvasWidth": 800,
    "canvasHeight": 600,
    "gravity": {{ "x": 0, "y": 0.5 }},
    "targetFPS": 60
  }}
}}"#, 
        uuid::Uuid::new_v4().to_string(),
        project_name,
        chrono::Utc::now().to_rfc3339(),
        chrono::Utc::now().to_rfc3339(),
        template
    );

    let project_file = full_path.join("game-project.json");
    fs::write(&project_file, project_data)
        .map_err(|e| format!("Failed to create project file: {}", e))?;

    // Create basic game engine files
    let app_tsx_content = r#"import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { GameEngine } from './game/GameEngine';

export default function App() {
  return (
    <View style={styles.container}>
      <GameEngine />
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
"#;

    fs::write(full_path.join("App.tsx"), app_tsx_content)
        .map_err(|e| format!("Failed to create App.tsx: {}", e))?;

    let game_engine_content = r#"import React, { useEffect, useRef } from 'react';
import { View, Dimensions } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber/native';

const { width, height } = Dimensions.get('window');

export function GameEngine() {
  return (
    <View style={{ flex: 1, width, height }}>
      <Canvas>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} />
        <GameScene />
      </Canvas>
    </View>
  );
}

function GameScene() {
  const meshRef = useRef();

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.x += delta;
      meshRef.current.rotation.y += delta * 0.5;
    }
  });

  return (
    <mesh ref={meshRef}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={'orange'} />
    </mesh>
  );
}
"#;

    fs::write(game_dir.join("GameEngine.tsx"), game_engine_content)
        .map_err(|e| format!("Failed to create GameEngine.tsx: {}", e))?;

    Ok(format!("Project '{}' created successfully at {}", project_name, full_path.display()))
}

#[tauri::command]
async fn start_expo_dev_server(project_path: String) -> Result<String, String> {
    let output = Command::new("npx")
        .args(&["expo", "start", "--tunnel"])
        .current_dir(&project_path)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start dev server: {}", e))?;

    // Return the process ID for tracking
    Ok(format!("Dev server started with PID: {}", output.id()))
}

#[tauri::command]
async fn get_expo_qr_code(project_path: String) -> Result<String, String> {
    // This would typically parse the dev server output to extract the QR code URL
    // For now, return a placeholder
    Ok("exp://192.168.1.100:8081".to_string())
}

#[tauri::command]
async fn stop_expo_dev_server(pid: u32) -> Result<(), String> {
    #[cfg(unix)]
    {
        Command::new("kill")
            .args(&["-TERM", &pid.to_string()])
            .output()
            .map_err(|e| format!("Failed to stop dev server: {}", e))?;
    }
    
    #[cfg(windows)]
    {
        Command::new("taskkill")
            .args(&["/PID", &pid.to_string(), "/F"])
            .output()
            .map_err(|e| format!("Failed to stop dev server: {}", e))?;
    }
    
    Ok(())
}

#[tauri::command]
async fn execute_terminal_command(command: String, working_dir: String) -> Result<String, String> {
    // Kill existing processes on common ports before starting new ones
    if command.contains("bun start") || command.contains("npm start") || command.contains("expo start") {
        let _ = kill_processes_on_ports(&[3000, 8081, 19000, 19001, 19002]);
    }

    // Expand ~ to home directory
    let expanded_dir = if working_dir == "~" {
        std::env::var("HOME").unwrap_or_else(|_| "/".to_string())
    } else if working_dir.starts_with("~/") {
        let home = std::env::var("HOME").unwrap_or_else(|_| "/".to_string());
        working_dir.replacen("~", &home, 1)
    } else {
        working_dir
    };

    let mut cmd = if cfg!(target_os = "windows") {
        let mut cmd = Command::new("cmd");
        cmd.args(&["/C", &command]);
        cmd
    } else {
        let mut cmd = Command::new("bash");
        cmd.args(&["-c", &command]);
        cmd
    };

    // Set environment variables for better shell experience
    cmd.env("TERM", "xterm-256color");
    cmd.env("PATH", std::env::var("PATH").unwrap_or_default());

    let output = cmd
        .current_dir(&expanded_dir)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output()
        .map_err(|e| format!("Failed to execute command: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    let stderr = String::from_utf8_lossy(&output.stderr);

    if output.status.success() {
        if stdout.is_empty() && stderr.is_empty() {
            Ok("Command executed successfully".to_string())
        } else {
            Ok(stdout.to_string())
        }
    } else {
        if stderr.is_empty() {
            Ok(stdout.to_string())
        } else {
            Err(stderr.to_string())
        }
    }
}

fn kill_processes_on_ports(ports: &[u16]) -> Result<(), String> {
    for &port in ports {
        if cfg!(target_os = "windows") {
            let _ = Command::new("cmd")
                .args(&["/C", &format!("for /f \"tokens=5\" %a in ('netstat -aon ^| find \":{port}\"') do taskkill /f /pid %a")])
                .output();
        } else {
            let _ = Command::new("bash")
                .args(&["-c", &format!("lsof -ti:{port} | xargs -r kill -9")])
                .output();
        }
    }
    Ok(())
}

#[derive(serde::Serialize)]
struct ProjectStructure {
    name: String,
    scenes: Vec<String>,
    components: Vec<String>,
    scripts: Vec<String>,
    assets: ProjectAssets,
}

#[derive(serde::Serialize)]
struct ProjectAssets {
    images: Vec<String>,
    sounds: Vec<String>,
    fonts: Vec<String>,
}

#[tauri::command]
async fn read_project_structure(project_path: String) -> Result<ProjectStructure, String> {
    let project_dir = Path::new(&project_path);
    
    if !project_dir.exists() {
        return Err("Project directory does not exist".to_string());
    }

    let project_name = project_dir
        .file_name()
        .and_then(|name| name.to_str())
        .unwrap_or("Unknown Project")
        .to_string();

    // Read scenes (look for .scene files or directories)
    let mut scenes = Vec::new();
    if let Ok(entries) = fs::read_dir(&project_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_file() {
                if let Some(ext) = path.extension() {
                    if ext == "scene" {
                        if let Some(name) = path.file_stem().and_then(|s| s.to_str()) {
                            scenes.push(name.to_string());
                        }
                    }
                }
            }
        }
    }
    
    if scenes.is_empty() {
        scenes.push("Main Scene".to_string());
    }

    // Read components (look for .tsx/.ts files in components directory)
    let mut components = Vec::new();
    let components_dir = project_dir.join("components");
    if components_dir.exists() {
        if let Ok(entries) = fs::read_dir(&components_dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                if path.is_file() {
                    if let Some(ext) = path.extension() {
                        if ext == "tsx" || ext == "ts" {
                            if let Some(name) = path.file_stem().and_then(|s| s.to_str()) {
                                components.push(format!("{}.{}", name, ext.to_str().unwrap()));
                            }
                        }
                    }
                }
            }
        }
    }
    
    if components.is_empty() {
        components.push("Player.tsx".to_string());
        components.push("Enemy.tsx".to_string());
    }

    // Read scripts (look for .ts/.js files)
    let mut scripts = Vec::new();
    if let Ok(entries) = fs::read_dir(&project_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_file() {
                if let Some(ext) = path.extension() {
                    if ext == "ts" || ext == "js" {
                        if let Some(name) = path.file_stem().and_then(|s| s.to_str()) {
                            scripts.push(format!("{}.{}", name, ext.to_str().unwrap()));
                        }
                    }
                }
            }
        }
    }
    
    if scripts.is_empty() {
        scripts.push("GameLogic.ts".to_string());
        scripts.push("Utils.ts".to_string());
    }

    // Read assets
    let mut images = Vec::new();
    let mut sounds = Vec::new();
    let mut fonts = Vec::new();

    let assets_dir = project_dir.join("assets");
    if assets_dir.exists() {
        // Read images
        let images_dir = assets_dir.join("images");
        if images_dir.exists() {
            if let Ok(entries) = fs::read_dir(&images_dir) {
                for entry in entries.flatten() {
                    let path = entry.path();
                    if path.is_file() {
                        if let Some(ext) = path.extension() {
                            if ["png", "jpg", "jpeg", "gif", "svg"].contains(&ext.to_str().unwrap_or("")) {
                                if let Some(name) = path.file_name().and_then(|s| s.to_str()) {
                                    images.push(name.to_string());
                                }
                            }
                        }
                    }
                }
            }
        }

        // Read sounds
        let sounds_dir = assets_dir.join("sounds");
        if sounds_dir.exists() {
            if let Ok(entries) = fs::read_dir(&sounds_dir) {
                for entry in entries.flatten() {
                    let path = entry.path();
                    if path.is_file() {
                        if let Some(ext) = path.extension() {
                            if ["mp3", "wav", "ogg", "m4a"].contains(&ext.to_str().unwrap_or("")) {
                                if let Some(name) = path.file_name().and_then(|s| s.to_str()) {
                                    sounds.push(name.to_string());
                                }
                            }
                        }
                    }
                }
            }
        }

        // Read fonts
        let fonts_dir = assets_dir.join("fonts");
        if fonts_dir.exists() {
            if let Ok(entries) = fs::read_dir(&fonts_dir) {
                for entry in entries.flatten() {
                    let path = entry.path();
                    if path.is_file() {
                        if let Some(ext) = path.extension() {
                            if ["ttf", "otf", "woff", "woff2"].contains(&ext.to_str().unwrap_or("")) {
                                if let Some(name) = path.file_name().and_then(|s| s.to_str()) {
                                    fonts.push(name.to_string());
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // Add default assets if none found
    if images.is_empty() {
        images.push("player.png".to_string());
        images.push("background.png".to_string());
    }
    if sounds.is_empty() {
        sounds.push("jump.wav".to_string());
        sounds.push("music.mp3".to_string());
    }
    if fonts.is_empty() {
        fonts.push("game-font.ttf".to_string());
    }

    Ok(ProjectStructure {
        name: project_name,
        scenes,
        components,
        scripts,
        assets: ProjectAssets {
            images,
            sounds,
            fonts,
        },
    })
}

#[tauri::command]
async fn create_file(file_path: String, content: String) -> Result<(), String> {
    if let Some(parent) = Path::new(&file_path).parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(&file_path, content).map_err(|e| e.to_string())
}

#[tauri::command]
async fn create_directory(dir_path: String) -> Result<(), String> {
    fs::create_dir_all(&dir_path).map_err(|e| e.to_string())
}

#[tauri::command]
async fn delete_file(file_path: String) -> Result<(), String> {
    let path = Path::new(&file_path);
    if path.is_file() {
        fs::remove_file(path).map_err(|e| e.to_string())
    } else if path.is_dir() {
        fs::remove_dir_all(path).map_err(|e| e.to_string())
    } else {
        Err("Path does not exist".to_string())
    }
}

#[tauri::command]
async fn rename_file(old_path: String, new_path: String) -> Result<(), String> {
    fs::rename(&old_path, &new_path).map_err(|e| e.to_string())
}

#[derive(serde::Serialize)]
struct FileTreeItem {
    name: String,
    path: String,
    is_directory: bool,
    children: Option<Vec<FileTreeItem>>,
}

#[tauri::command]
async fn read_directory_tree(dir_path: String) -> Result<Vec<FileTreeItem>, String> {
    fn read_dir_recursive(path: &Path) -> Result<Vec<FileTreeItem>, String> {
        let mut items = Vec::new();
        
        if !path.exists() {
            return Ok(items);
        }

        let entries = fs::read_dir(path).map_err(|e| e.to_string())?;
        
        for entry in entries {
            let entry = entry.map_err(|e| e.to_string())?;
            let path = entry.path();
            let name = path.file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("Unknown")
                .to_string();

            // Skip hidden files and common build directories
            if name.starts_with('.') || name == "node_modules" || name == "target" {
                continue;
            }

            let is_directory = path.is_dir();
            let children = if is_directory {
                Some(read_dir_recursive(&path)?)
            } else {
                None
            };

            items.push(FileTreeItem {
                name,
                path: path.to_string_lossy().to_string(),
                is_directory,
                children,
            });
        }

        // Sort: directories first, then files, both alphabetically
        items.sort_by(|a, b| {
            match (a.is_directory, b.is_directory) {
                (true, false) => std::cmp::Ordering::Less,
                (false, true) => std::cmp::Ordering::Greater,
                _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
            }
        });

        Ok(items)
    }

    read_dir_recursive(Path::new(&dir_path))
}

#[tauri::command]
async fn open_file_in_editor(file_path: String) -> Result<(), String> {
    // Try VS Code first, then other editors
    let editors = vec![
        ("code", vec![&file_path]),
        ("code-insiders", vec![&file_path]),
        ("subl", vec![&file_path]),
        ("atom", vec![&file_path]),
        ("vim", vec![&file_path]),
        ("nano", vec![&file_path]),
    ];

    for (editor, args) in editors {
        match Command::new(editor)
            .args(&args)
            .spawn()
        {
            Ok(_) => return Ok(()),
            Err(_) => continue,
        }
    }

    // If no editor found, try system default
    #[cfg(target_os = "linux")]
    {
        match Command::new("xdg-open").arg(&file_path).spawn() {
            Ok(_) => return Ok(()),
            Err(_) => {}
        }
    }

    #[cfg(target_os = "macos")]
    {
        match Command::new("open").arg(&file_path).spawn() {
            Ok(_) => return Ok(()),
            Err(_) => {}
        }
    }

    #[cfg(target_os = "windows")]
    {
        match Command::new("cmd").args(&["/C", "start", &file_path]).spawn() {
            Ok(_) => return Ok(()),
            Err(_) => {}
        }
    }

    Err("No suitable editor found".to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            save_project,
            load_project,
            open_file_dialog,
            save_file_dialog,
            select_directory_dialog,
            create_expo_project,
            create_game_project_structure,
            start_expo_dev_server,
            get_expo_qr_code,
            stop_expo_dev_server,
            execute_terminal_command,
            read_project_structure,
            create_file,
            create_directory,
            delete_file,
            rename_file,
            read_directory_tree,
            open_file_in_editor
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

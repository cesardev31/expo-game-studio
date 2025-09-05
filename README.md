# Expo Game Studio

A visual game engine for creating 2D mobile games without React Native knowledge. Built with Tauri + React.

## Features

- 🎮 **Visual Scene Editor**: Drag & drop interface with grid-based canvas
- 🖼️ **Asset Management**: Import and organize sprites, sounds, and music
- 🎯 **Object Properties**: Edit transform, physics, and behavior properties
- 📱 **Expo Integration**: Preview in Expo Go and build with EAS
- 🔧 **Code Generation**: Automatically generates React Native + expo-game-support projects
- 🎨 **Modern UI**: VS Code-inspired dark theme interface

## Getting Started

1. **Install Dependencies**
   ```bash
   bun install
   ```

2. **Start Development Server**
   ```bash
   bun run dev
   ```

3. **Create Your First Game**
   - Import assets using the "Import" button in the Asset Panel
   - Drag sprites from Asset Panel to Scene Editor
   - Adjust properties in the Properties Panel
   - Click "Export" to generate React Native project

## Workflow

1. **Design**: Create scenes visually with drag & drop
2. **Preview**: Test in Expo Go for instant feedback
3. **Export**: Generate complete React Native project
4. **Build**: Use EAS Build for production apps

## Architecture

```
Visual Editor (Tauri + React)
    ↓ generates
React Native Project + expo-game-support
    ↓ preview/build
Expo Go / EAS Build → iOS/Android Apps
```

## Tech Stack

- **Editor**: Tauri + React + TypeScript
- **Runtime**: expo-game-support (physics, audio, rendering)
- **Platform**: Expo + React Native
- **Build**: EAS Build

## Recommended IDE Setup

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)

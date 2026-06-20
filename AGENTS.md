# AGENTS.md - MarkditorApp Guide

## Quick Start

### IMPORTANT: Backend Preference
- **Tauri is preferred** over Electron. Use `dev:tauri` and `build:tauri` commands
- **Electron exists for compatibility** but has incomplete Platform APIs
- Migration path: Encapsulated IPC communication in `shared/platform_api.d.ts`

### Package Management
- **pnpm** is the recommended package manager for frontend development
- Package lockfile: `pnpm-lock.yaml`
- Use `pnpm install` instead of `npm install` for consistent environments

### Core Development Commands

**Initial Setup:**
```bash
# Install all dependencies with pnpm
pnpm install
```

**Development:**
```bash
# Tauri (recommended for development)
npm run dev:tauri

# Electron (legacy, still supported)
npm run dev:electron
```

**Building:**
```bash
# Tauri (preferred for distribution)
npm run build:tauri

# Electron (legacy)
npm run build:electron
```

**Testing:**
```bash
# End-to-end tests with Playwright
npm run e2e
```

## Architecture Overview

### Backend Structure
- **`src-tauri/`**: Tauri Rust backend (primary)
- **`electron/`**: Electron JavaScript backend (legacy, partially implemented)
- **Shared API**: `shared/platform_api.d.ts` - abstracts backend differences

### Frontend Structure
- **`src/`**: React frontend
- **`shared/`**: Cross-platform type definitions
- **`electron/`**: Electron-specific IPC handlers

### Build Artifacts
```bash
dist/              # Web build output (for both backends)
dist-electron/    # Electron builds (main + preload)
dist-tauri/       # Tauri builds (Rust binary + assets)
```

## Key Files and Patterns

### Backend Implementation
**Electron (more complete):**
- **`electron/main/index.ts`**: Main entry point
- **`electron/main/handler/api_handlers.ts`**: Complete Platform API implementation
- **`electron/main/main_window.ts`**: Window management

**Tauri (basic):**
- **`src-tauri/Cargo.toml`**: Basic Rust package
- **`src-tauri/src/lib.rs`**: Tauri configuration
- **`src-tauri/tauri.conf.json`**: Tauri configuration

### Frontend Architecture
- **IPC Layer**: `shared/platform_api.d.ts` provides cross-platform abstraction
- **Entry Point**: `src/App.tsx` with main window and editor
- **State Management**: Zustand stores (`src/store/`) for navigation, documents, preferences

### Build Configuration
- **`vite.config.ts`**: Electron development build
- **`vite.config.tauri.ts`**: Tauri development build
- **`package.json`**: Scripts differentiate between backends

## Platform API (Cross-Backend Abstraction)

The `shared/platform_api.d.ts` defines the interface that works across both Electron and Tauri backends.

**Key Methods Available:**
- **File Operations**: `selectFile()`, `readFile()`, `saveFile()`, `createFile()`, `deleteFile()`
- **Directory Operations**: `selectDirectory()`, `listDirectories()`, `createDir()`, `deleteDir()`
- **Window Management**: `win.close()`, `win.minimize()`, `win.toggleMaximize()`
- **System Operations**: `os.readCliArgs()`, `os.setAsDefaultOpenApp()`

**New Feature - Drag & Drop Directory Operations:**
- **`moveDir(sourcePath: string, targetDir: string): Promise<boolean>`**: Move a directory to a new location
- **Usage**: Drag a directory and drop it onto another directory to move it

**Backend Migration:** Changing from Electron to Tauri is straightforward because all backend-specific code is encapsulated in the IPC handlers, leaving the frontend unchanged.

## Development Workflow Gotchas

### Electron vs Tauri Differences

**When to use Electron:**
- Windows 10/11 platform APIs required
- Mature platform integration
- Existing Electron features needed

**When to use Tauri:**
- Cross-platform distribution (macOS, Linux)
- Rust ecosystem integration
- Modern desktop app architecture

### Build Order
```bash
# For Electron, type check before building
npm run build:electron  # Runs: tsc && vite build --mode=electron && electron-builder

# For Tauri, separate steps
npm run build:before_tauri  # Type check + Vite build
npm run build:tauri        # cargo tauri build
```

### Testing Considerations
- **E2E tests**: Require Electron build (`npm run pree2e`)
- **Platform APIs**: Test differently on each backend
- **File operations**: Must work across Windows, macOS, Linux
- **Drag & Drop Testing**: Test on desktop with native OS support

## Common Issues and Solutions

### 1. Backend Not Starting
**Symptoms:** App launches but no content shown
**Solution:**
```bash
# Check Tauri logs
npm run dev:tauri

# For Electron
npm run dev:electron
```

### 2. Platform API Failures
**Symptoms:** File operations not working
**Solution:** Verify the correct backend is running and the platform API is implemented in the respective backend

### 3. Drag & Drop Directory Operations
**Symptoms:** Directory drag and drop functionality not working as expected
**Solution:**
```bash
# Ensure drag and drop permissions are enabled
# Check browser drag and drop event handling in DirectoryItem.tsx
# Verify backend API support for directory operations
# Enable native drag and drop event listeners in App.tsx
```

### 4. Build Failures
**Symptoms:** TypeScript compilation errors
**Solution:**
```bash
# Type check first
npm run build:electron  # or build:tauri
```

## VSCode Development

### Recommended Extensions
- **Tauri DevTools** (`rust-lang.rust-analyzer`)
- **Electron Debugger** (`mxsmn.vscode-electron`)  
- **TypeScript ESLint** (`dbaeumer.vscode-eslint`)

### Debugging Configuration
**Launch.json** handles both backends:
- **Tauri Debug**: Uses Rust debugging
- **Electron Debug**: Standard Electron debugging

## Migration Guide: Electron → Tauri

### Step 1: Switch Development Commands
```bash
# From:
npm run dev:electron

# To:
npm run dev:tauri
```

### Step 2: Update Build Commands
```bash
# From:
npm run build:electron

# To:
npm run build:tauri
```

### Step 3: Adapt Platform APIs
Backend-specific implementations (`electron/main/handler/api_handlers.ts` vs Tauri Rust code) adapt to the new platform, but frontend (`shared/platform_api.d.ts`) remains unchanged.

### Step 4: Cross-Platform Testing
Test on all target platforms (Windows, macOS, Linux) since Tauri's distribution model differs from Electron's.

## Commands Reference

### Development
| Command | Description | Backend |
|---------|-------------|---------|
| `npm run dev:tauri` | Start Tauri development server | Tauri |
| `npm run dev:electron` | Start Electron development server | Electron |
| `npm run build:tauri` | Build Tauri application | Tauri |
| `npm run build:electron` | Build Electron application | Electron |
| `npm run e2e` | Run end-to-end tests | Both |

### Build Artifacts
- **Electron**: `dist-electron/main/index.js`, `dist-electron/preload/index.js`
- **Tauri**: `target/release/app` (Rust binary), asset files in `dist/`

## Team Conventions

### Naming
- **Frontend**: React components use PascalCase (`<App>`, `<Editor>`)
- **Backend**: Rust modules use snake_case (`lib.rs`, `tauri.conf.json`)

### Files
- **Frontend**: `src/<feature>/Component.tsx` pattern
- **Backend**: `electron/main/handler/api_handlers.ts` for IPC
- **Shared**: `shared/` directory for cross-platform types

### Documentation
- **README.md**: English, README.zh-CN.md for Chinese
- **Architecture**: Described in README.md Project Architecture section
- **API**: Documented in `shared/platform_api.d.ts`

## Troubleshooting

### Common Error: "Cannot find module '@tauri-apps/api'"
**Solution:**
```bash
# Ensure all dependencies are installed
pnpm install

# If using Tauri, check Cargo.toml for correct version
# tauri version: 1.5.4 in package.json, 1.5.1 in Cargo.toml
```

### Common Error: "Platform API not implemented"
**Solution:**
- Check if the correct backend is running
- Implement missing platform APIs in the respective backend
- Electron has more complete implementation, Tauri may need additional implementation

### Common Error: Build fails with TypeScript errors
**Solution:**
```bash
# Type check first
npm run build:electron  # or build:tauri
```

## Project Notes

### Platform API Implementation Status

**Electron (complete):**
- All platform APIs implemented in `electron/main/handler/api_handlers.ts`
- File system operations, window management, dialog handling

**Tauri (partial):**
- Basic structure in `src-tauri/src/lib.rs`
- Many platform APIs not yet implemented

### New Feature - Drag & Drop Directory Operations

#### Implementation Details:
1. **Frontend Components:**
   - Enhanced `DirectoryItem.tsx` with drag and drop event handlers
   - Added `DragPreview.tsx` for visual feedback during drag operations
   - Updated `DirectoryPanel.tsx` with drag-over state handling

2. **Backend APIs:**
   - Added `moveDir(sourcePath: string, targetDir: string): Promise<boolean>` to `shared/platform_api.d.ts`
   - Implemented move functionality in `electron/main/handler/api_handlers.ts`
   - Added utility function `moveDirectory()` in `electron/main/utils/directoryUtils.ts`

3. **Application Integration:**
   - Added global drag and drop event listeners in `App.tsx`
   - Support for copying directory paths for external drag operations
   - Cross-platform drag and drop event handling

#### User Experience:
1. **Drag Operation:**
   - Left-click and hold on a directory in the sidebar
   - Drag the directory over another directory
   - Visual feedback shows drop target area
   - Release mouse button to move directory

2. **Visual Feedback:**
   - Directories show active drop state when dragged over
   - Drag preview shows destination directory
   - Smooth animated feedback

3. **Backend Processing:**
   - Move operation uses native `fs.renameSync()` for efficiency
   - Target existence validation prevents overwriting
   - Automatic directory structure refresh after move
   - Error handling for permission and path issues

#### Browser Support:
- **Modern Browsers:** Full drag and drop support
- **Safari:** Limited drag and drop support
- **Edge/Chrome:** Full drag and drop support
- **Firefox:** Full drag and drop support

#### Performance Considerations:
- **Async Operations:** All move operations are async to prevent UI blocking
- **Error Handling:** Comprehensive error handling for all move scenarios
- **State Management:** Efficient state updates after directory movement
- **Resource Management:** Proper cleanup of drag event listeners

#### Security Considerations:
- **Path Validation:** Validates source and target paths before moving
- **Permission Checks:** Ensures appropriate permissions for move operations
- **Security Boundaries:** Respects OS-level security restrictions
- **Sandboxing:** All file operations are sandboxed through the platform API

### Internationalization
- **Status:** WIP (see README.md TODOs)
- **Framework:** i18next with React integration
- **Files:** `src/i18n/` directory

### Build Platform Support
- **Windows:** Fully supported (primary target)
- **macOS:** Technically available, testing needed
- **Linux:** Technically available, testing needed

### Third-party Dependencies
- **Vditor:** Modified version of the original (https://github.com/greyovo/vditor)
- **Tauri:** Preferred modern Rust framework for desktop apps
- **Electron:** Legacy desktop framework with mature platform APIs

## Key Insights for Newcomers

1. **Backend Choice Matters:** Tauri is preferred but Electron has more complete APIs
2. **Cross-Platform Abstraction:** `shared/platform_api.d.ts` enables switching backends
3. **Build Complexity:** Electron and Tauri have different build processes
4. **Platform APIs:** File operations, window management, and system integration work differently on each backend
5. **Testing Strategy:** E2E tests require Electron build
6. **Development Workflow:** Use Tauri for new features, Electron for platform-specific fixes
7. **Drag & Drop Feature:** New directory drag and drop functionality allows hierarchical structure changes

This file is based on the current codebase structure and represents the most likely scenarios agents will encounter. Always verify actual behavior before making changes.

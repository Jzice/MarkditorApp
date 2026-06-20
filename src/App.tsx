import { Editor } from "./feat/editor/Editor";
import { useEffect, useState } from "react";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "./components/ui/resizable";
import { DirectoryPanel } from "./feat/directory_panel/DirectoryPanel";
import useNavigationStore from "./store/navigation";
import { WindowTitleBar } from "./feat/title_bar/TitleBar";
import useDocumentStore from "./store/document";
import { Welcome } from "./feat/welcome/Welcome";
import { Theme } from "@radix-ui/themes";
import { Toaster } from "sonner";
import usePreferenceStore from "./store/preference";
import { UnsaveAlertDialog } from "./feat/editor/UnsaveAlertDialog";
import { PlatformAPI } from "@/ipc";
import { openFile, setRootDir } from "@/store/directory";
import { initDirectoryOpenListener } from "@/store/preference";
import { getParentDirectory } from "./utils/path";
import { toast } from "sonner";

async function onAppLaunch() {
  const pathArg = (await PlatformAPI.os.readCliArgs()).source
  if (pathArg) {
    if (await PlatformAPI.exists(pathArg)) {
      openFile(pathArg)
      setRootDir(getParentDirectory(pathArg))
    }
  }
}

let unlistenDirOpen: () => void | undefined

// After DOM is ready
async function onAppReady() {
  registerListeners()
  setupDragDropHandlers()
}

function onAppExit() {
  unregisterListeners()
}

function registerListeners(): void {
  unlistenDirOpen = initDirectoryOpenListener()
}

function unregisterListeners(): void {
  unlistenDirOpen?.()
}

function setupDragDropHandlers(): void {
  const appElement = document.querySelector('.app-container')
  
  if (!appElement) return

  appElement.addEventListener('dragover', (e: Event) => {
    e.preventDefault()
    const dragEvent = e as DragEvent
    dragEvent.dataTransfer!.dropEffect = 'move'
  })

  appElement.addEventListener('drop', (e: Event) => {
    e.preventDefault()
    const dragEvent = e as DragEvent
    
    const dragData = dragEvent.dataTransfer?.getData('text/plain')
    if (!dragData) return
    
    try {
      const { path: sourcePath, type: sourceType } = JSON.parse(dragData)
      
      // Check if dropped on a directory panel
      const targetElement = e.target as HTMLElement
      if (targetElement.closest('.directory-panel')) {
        const directoryPath = targetElement.closest('.directory-item')?.getAttribute('data-path')
        
        if (directoryPath && sourcePath !== directoryPath && sourceType === 'dir') {
          PlatformAPI.moveDir(sourcePath, directoryPath).then(success => {
            if (success) {
              toast.success('目录移动成功')
            } else {
              toast.error('目录移动失败')
            }
          })
        }
      }
    } catch (error) {
      console.error('Drag and drop error:', error)
      toast.error('目录移动失败')
    }
  })
}

export function ThemedApp() {
  // Right after the DOM is ready
  useEffect(() => {
    onAppReady()
    return onAppExit
  }, [])

  const themeMode = usePreferenceStore((state) => state.themeMode())
  return (
    <Theme appearance={themeMode} className={themeMode === "dark" ? "dark" : ""}>
      <App />
      <Toaster position="bottom-right"
        theme={themeMode} closeButton duration={3000} richColors
        toastOptions={{
          actionButtonStyle: {
            background: "transparent",
            color: "transparent",
          },
          cancelButtonStyle: {
            background: "transparent",
            color: "transparent",
          },
        }}
      />

      {/* Global Alert Dialogs */}
      <UnsaveAlertDialog />
      {/* <ThemePanel /> */}
    </Theme>
  )
}

const App = () => {
  const showSidePanel = useNavigationStore((state) => state.sidebarExpanded);
  const [panelSize, setPanelSize] = useState(20)
  const onResize = (size: number) => setPanelSize(size)
  const titleBarHeight = 32;

  const hasDoc = useDocumentStore((state) => state.hasDocOpened());

  return (
    <div>
      <div style={{ height: titleBarHeight }}>
        <WindowTitleBar />
      </div>
      <div className="flex border-t" style={{ height: `calc(100vh - ${titleBarHeight}px)` }} >
        <ResizablePanelGroup direction="horizontal">

          {/* Sidebar - directory panel */}
          {showSidePanel && (
            <>
              <ResizablePanel id="DirectorySidePanel" order={1}
                defaultSize={panelSize} minSize={15} maxSize={45}
                onResize={onResize}>
                <DirectoryPanel />
              </ResizablePanel>
              <ResizableHandle style={{ width: 0 }} id="handle" />
            </>
          )}

          {/* Main Editor, or Welcome page. */}
          <ResizablePanel id="mainEditor" order={2}>
            {hasDoc ? <Editor /> : <Welcome />}
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  )
};


onAppLaunch()
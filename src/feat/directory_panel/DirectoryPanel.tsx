
import { FolderOpenIcon } from "@heroicons/react/24/outline";
import { extractChildrenNode } from "./DirectoryItem";
import { Button, ScrollArea, } from "@radix-ui/themes";
import useDirectoryStore, { selectRootDir, moveEntity, clearMove, setMoveTargetPath, setSelectedPath, setForceExpandDir } from '@/store/directory';
import { DirectoryPanelHeader } from "./DirectoryPanelHeader";
import { DirectoryContextMenu } from "./DirectoryContextMenu";
import { dialogActions } from "@/store/dialog";
import { useState, useEffect } from "react";
import { DragPreview } from "./DragPreview";
import { toast } from "sonner";

function DirectoryEmptyView() {

  function willSelectDir() {
    dialogActions.showUnsaveAlertIfNeeded({ doNext: selectRootDir })
  }

  return (
    <>
      <div className="flex flex-col items-center justify-center h-full">
        <p className="text-gray-400 m-3 select-none">😶 没有文件</p>
        <Button onClick={willSelectDir}>
          <FolderOpenIcon width="16" height="16" /> 打开...
        </Button>
      </div>
    </>
  )
}


function DirectoryTreeView() {
  const children = useDirectoryStore((state) => state.root?.children ?? [])
  const rootDir = useDirectoryStore((state) => state.root)
  const moveSource = useDirectoryStore((state) => state.moveSource)
  const [dragOver, setDragOver] = useState(false)
  const [draggedSource, setDraggedSource] = useState<{path: string, name: string} | null>(null)

  // ---- Global handlers for long-press move mode ----
  useEffect(() => {
    const currentSource = useDirectoryStore.getState().moveSource
    if (!currentSource) return

    const handleGlobalMouseMove = (e: MouseEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)
      if (!el) { setMoveTargetPath(null); return }

      // 1. Check if hovering over a child directory item
      const item = (el as HTMLElement).closest('[data-type="dir"]')
      if (item) {
        const path = item.getAttribute('data-path')
        if (path && path !== currentSource.path) {
          setMoveTargetPath(path)
          return
        }
        setMoveTargetPath(null)
        return
      }

      // 2. Check if hovering over the root directory area (empty space in ScrollArea)
      const rootArea = document.querySelector('[data-root-area="true"]')
      if (rootArea) {
        const root = useDirectoryStore.getState().root
        if (root && root.path !== currentSource.path) {
          const rect = rootArea.getBoundingClientRect()
          if (e.clientX >= rect.left && e.clientX <= rect.right &&
              e.clientY >= rect.top && e.clientY <= rect.bottom) {
            setMoveTargetPath(root.path)
            return
          }
        }
      }
      setMoveTargetPath(null)
    }

    const handleGlobalMouseUp = (e: MouseEvent) => {
      const src = useDirectoryStore.getState().moveSource
      if (!src) return

      // Determine target directory path
      const resolveTarget = (): string | null => {
        const el = document.elementFromPoint(e.clientX, e.clientY)
        if (!el) return null

        // Check child directory items
        const item = (el as HTMLElement).closest('[data-type="dir"]')
        if (item) {
          const path = item.getAttribute('data-path')
          if (path && path !== src.path) return path
          return null // same node → silent cancel
        }

        // Check root directory area
        const rootArea = document.querySelector('[data-root-area="true"]')
        if (rootArea) {
          const root = useDirectoryStore.getState().root
          if (root && root.path !== src.path) {
            const rect = rootArea.getBoundingClientRect()
            if (e.clientX >= rect.left && e.clientX <= rect.right &&
                e.clientY >= rect.top && e.clientY <= rect.bottom) {
              return root.path
            }
          }
        }
        return null
      }

      const targetDirPath = resolveTarget()
      if (targetDirPath) {
        moveEntity(src.path, targetDirPath).then(success => {
          if (success) {
            // Data already refreshed inside moveEntity; just expand + select
            setForceExpandDir(targetDirPath)
            setSelectedPath(targetDirPath)
            toast.success('已移动到目标目录')
          } else {
            toast.error('移动失败，目标位置已存在同名文件或目录')
          }
        })
      } else if (useDirectoryStore.getState().moveSource) {
        // Released on same node → silent cancel (no error toast)
        // Released on invalid target → show error
        const el = document.elementFromPoint(e.clientX, e.clientY)
        const onSameNode = el && (el as HTMLElement).closest('[data-type="dir"]')?.getAttribute('data-path') === src.path
        if (!onSameNode) {
          toast.error('只能移动到目录节点')
        }
      }
      clearMove()
    }

    document.addEventListener('mousemove', handleGlobalMouseMove)
    document.addEventListener('mouseup', handleGlobalMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove)
      document.removeEventListener('mouseup', handleGlobalMouseUp)
    }
  }, [moveSource])

  const childrenNode = extractChildrenNode(children, 0)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
    try {
      const dragData = e.dataTransfer.getData('text/plain')
      if (dragData) {
        const { path, name } = JSON.parse(dragData)
        setDraggedSource({ path, name: name || path.split(/[/\\]/).pop() })
      }
    } catch { /* ignore */ }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX, y = e.clientY
    if (x <= rect.left || x >= rect.right || y <= rect.top || y >= rect.bottom) {
      setDragOver(false)
      setDraggedSource(null)
    }
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    setDraggedSource(null)

    const dragData = e.dataTransfer.getData('text/plain')
    if (!dragData || !rootDir) return

    try {
      const { path: sourcePath } = JSON.parse(dragData)
      if (sourcePath === rootDir.path) return

      // If the drop target is a child DirectoryItem, let it handle via its onDrop;
      // otherwise move into root.
      const target = e.target as HTMLElement
      const childDirItem = target.closest('[data-type="dir"]')
      if (childDirItem) return // handled by DirItem's onDrop

      // Dropped on root background -> move into root
      const success = await moveEntity(sourcePath, rootDir.path)
      if (success) {
        setSelectedPath(rootDir.path)
        toast.success('已移动到根目录')
      } else {
        toast.error('移动失败')
      }
    } catch (error) {
      console.error('Drop error:', error)
    }
  }

  return (
    <>
      <DirectoryContextMenu entity={rootDir!}>
        <ScrollArea
          data-root-area="true"
          scrollbars="vertical"
          style={{ width: "auto" }}
          size={"1"}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={dragOver ? "bg-blue-50 border-2 border-dashed border-blue-400" : ""}
        >
          <div className="flex flex-col min-h-full">
            {childrenNode}
          </div>
        </ScrollArea>
      </DirectoryContextMenu>
      <DragPreview 
        sourcePath={draggedSource?.path || ""} 
        targetPath={rootDir?.path || ""} 
        isVisible={dragOver && !!draggedSource} 
      />

      {/* Long-press move mode indicator */}
      {moveSource && (
        <div className="px-3 py-1.5 text-xs text-orange-600 bg-orange-50 border-t border-orange-200 select-none">
          移动：{moveSource.name} → 拖到目标目录后释放
        </div>
      )}
    </>
  )
}

export function DirectoryPanel() {
  const root = useDirectoryStore((state) => state.root)

  return (
    <div className="flex flex-col h-full bg-background border-r">
      {root !== undefined && <DirectoryPanelHeader />}
      {root !== undefined ? <DirectoryTreeView /> : <DirectoryEmptyView />}
    </div>
  )
}
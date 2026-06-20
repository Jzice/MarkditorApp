import { ListItem } from "@/components/ListItem"
import { openDirectory, openFile, setSelectedPath, startMove, moveEntity, consumeJustExitedMove, setForceExpandDir } from "@/store/directory"
import useDirectoryStore from "@/store/directory"
import useDocumentStore from "@/store/document"
import { DocumentTextIcon } from "@heroicons/react/24/outline"
import { ChevronDown, ChevronRight, Folder, FolderClosed } from "lucide-react"
import { useState, useRef, useEffect } from "react"
import { isMarkdownFile } from "@/utils/path"
import { toast } from "sonner"
import { DirectoryContextMenu } from "./DirectoryContextMenu"
import { cn } from "@/utils/styles"
import { dialogActions } from "@/store/dialog"
// DirectoryEntity is globally declared in shared/entity.d.ts

interface DirectoryItemProps {
  entity: DirectoryEntity,
  open?: boolean,
  depth: number,
}

export function extractChildrenNode
  (dirs: DirectoryEntity[], depth: number) {
  if (!dirs || dirs.length === 0) {
    return []
  }
  const children = []
  for (const d of dirs) {
    children.push(
      <DirectoryItem key={d.path} depth={depth} entity={d} />
    )
  }
  return children
}


// ---- Long-press move constants ----
const LONG_PRESS_MS = 500

function DirItem(props: DirectoryItemProps) {
  const data = props.entity
  const selectedPath = useDirectoryStore((s) => s.selectedPath)
  const moveSource = useDirectoryStore((s) => s.moveSource)
  const moveTargetPath = useDirectoryStore((s) => s.moveTargetPath)
  const [dirOpened, setDirOpened] = useState(false)
  const childrenNode = dirOpened ? extractChildrenNode(data.children, props.depth + 1) : []
  const isSelected = selectedPath === data.path
  // Is this directory the current drop target (for move mode)?
  const isDropTarget = !!(moveSource && moveTargetPath === data.path && moveSource.path !== data.path)
  // Is this node the source being moved?
  const isMoveSrc = !!(moveSource && moveSource.path === data.path)

  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (longPressTimer.current) clearTimeout(longPressTimer.current)
    }
  }, [])

  // Auto-expand when forceExpandDir matches this node's path
  const forceExpandDir = useDirectoryStore((s) => s.forceExpandDir)
  const expansionHandled = useRef(false)
  useEffect(() => {
    if (forceExpandDir === data.path && !expansionHandled.current) {
      expansionHandled.current = true
      setDirOpened(true)
      setForceExpandDir(null)
    }
  }, [forceExpandDir, data.path])

  // Reset expansionHandled when tree data changes (re-creates DirItem)
  useEffect(() => {
    expansionHandled.current = false
  }, [data.children])

  // ---- Long-press timer (activates move mode) ----
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return
    longPressTimer.current = setTimeout(() => {
      longPressTimer.current = null
      startMove({ path: data.path, type: data.type, name: data.name })
    }, LONG_PRESS_MS)
  }

  const handleMouseUp = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  // ---- HTML5 DnD handlers (kept for compatibility) ----
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({
      type: data.type, path: data.path
    }))
    setSelectedPath(data.path)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    const dragData = e.dataTransfer.getData('text/plain')
    if (!dragData) return
    try {
      const { path: sourcePath } = JSON.parse(dragData)
      if (sourcePath === data.path || data.type !== 'dir') return
      e.dataTransfer.clearData()
      const success = await moveEntity(sourcePath, data.path)
      if (success) {
        setForceExpandDir(data.path)
        setSelectedPath(data.path)
        toast.success('移动成功')
      } else {
        toast.error('移动失败，目标位置已存在同名文件或目录')
      }
    } catch (error) {
      console.error('Drag and drop error:', error)
      toast.error('移动失败')
    }
  }

  function handleClick() {
    if (consumeJustExitedMove()) return
    setSelectedPath(data.path)
    if (dirOpened) {
      setDirOpened(false)
      return
    }
    openDirectory(data.path)
    setDirOpened(true)
  }

  const itemClass = cn(
    "pl-[12px] hover:bg-accent active:bg-accent focus:bg-accent text-foreground",
    "opacity-75 hover:opacity-100",
    isSelected && !isDropTarget && !isMoveSrc && "ring-1 ring-blue-400 bg-accent/80",
    isDropTarget && "ring-2 ring-blue-500 bg-blue-50",
    isMoveSrc && "ring-1 ring-orange-400 bg-orange-50 opacity-60",
  )

  const folderIcon = dirOpened
    ? <Folder className="w-[15px] opacity-75" /> : <FolderClosed className="w-[15px] opacity-75" />
  const arrow = dirOpened
    ? <ChevronDown className="w-[15px] opacity-75" /> : <ChevronRight className="w-[15px] opacity-75" />

  return (
    <>
      <ListItem
        className={itemClass}
        key={data.path}
        dataPath={data.path}
        dataType={data.type}
        leadingSpace={15 * props.depth}
        leading={arrow}
        onClick={handleClick}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        draggable
      >
        <div className="flex gap-2 justify-center items-center">{folderIcon} {data.name}</div>
      </ListItem>
      {childrenNode}
    </>
  )
}

function FileItem(props: DirectoryItemProps) {
  const data = props.entity
  const selectedPath = useDirectoryStore((s) => s.selectedPath)
  const moveSource = useDirectoryStore((s) => s.moveSource)
  const curDocPath = useDocumentStore((state) => state.path ?? "")
  const fileOpened = curDocPath === data.path
  const isSelected = selectedPath === data.path
  const isMoveSrc = !!(moveSource && moveSource.path === data.path)
  const fileIcon = <DocumentTextIcon className="w-[15px] opacity-75" />

  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (longPressTimer.current) clearTimeout(longPressTimer.current)
    }
  }, [])

  // ---- Long-press timer (activates move mode) ----
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return
    longPressTimer.current = setTimeout(() => {
      longPressTimer.current = null
      startMove({ path: data.path, type: data.type, name: data.name })
    }, LONG_PRESS_MS)
  }

  const handleMouseUp = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  // ---- HTML5 DnD handlers ----
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({
      type: data.type, path: data.path
    }))
    setSelectedPath(data.path)
  }

  function handleClick() {
    if (consumeJustExitedMove()) return
    setSelectedPath(data.path)
    if (useDocumentStore.getState().path === data.path) return
    if (!isMarkdownFile(data.path)) {
      toast.warning("暂不支持打开非 Markdown 文件")
      return
    }
    dialogActions.showUnsaveAlertIfNeeded(
      { doNext: () => openFile(data.path) }
    )
  }

  const itemClass = cn(
    "border-l-primary",
    fileOpened
      ? "border-l-[4px] bg-accent"
      : "pl-[12px] hover:bg-accent active:bg-accent text-accent-foreground opacity-75 hover:opacity-100",
    isSelected && !isMoveSrc && !fileOpened && "ring-1 ring-blue-400 bg-accent/80",
    isMoveSrc && "ring-1 ring-orange-400 bg-orange-50 opacity-60",
  )

  return (
    <ListItem
      className={itemClass}
      key={data.path}
      dataPath={data.path}
      dataType={data.type}
      leadingSpace={15 * props.depth}
      leading={<div className="opacity-0">{fileIcon}</div>}
      onClick={handleClick}
      onDragStart={handleDragStart}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      trailing={<span />}
      draggable
    >
      <div className="flex gap-2">{fileIcon} {data.name}</div>
    </ListItem>
  )
}

export default function DirectoryItem(props: DirectoryItemProps) {
  let child
  if (props.entity.type === "dir") {
    child = <DirItem entity={props.entity} depth={props.depth} open={props.open} />
  } else {
    child = <FileItem entity={props.entity} depth={props.depth} open={props.open} />
  }

  return (
    <DirectoryContextMenu entity={props.entity}>
      <div>{child}</div>
    </DirectoryContextMenu>
  )
}


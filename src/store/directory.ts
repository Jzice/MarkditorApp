import { PlatformAPI } from "@/ipc"
import { create } from "zustand"
import { closeCurrentDoc, closeDocIfNotExist, setDocument } from "./document"
import { findTargetDirRecursive, getDirectoryFromPath, getNameFromPath, getParentDirectory, isMarkdownFile } from "@/utils/path"
import useNavigationStore, { toggleSidebarExpanded } from "./navigation"
// DirectoryEntity is globally declared in shared/entity.d.ts

interface MoveSource {
  path: string
  type: "file" | "dir"
  name: string
}

interface DirectoryState {
  root?: DirectoryEntity,
  selectedPath: string | null,
  moveSource: MoveSource | null,
  moveTargetPath: string | null,
  /**
   * true while a long-press move operation is in progress (between long-press
   * activation and move completion / cancellation). Used for click suppression.
   */
  isMoveActive: boolean,
  /**
   * Path of a directory that should auto-expand on the next render.
   * Consumed by DirItem and cleared immediately.
   */
  forceExpandDir: string | null,
}

const useDirectoryStore = create<DirectoryState>(
  () => ({
    root: undefined,
    selectedPath: null,
    moveSource: null,
    moveTargetPath: null,
    isMoveActive: false,
    forceExpandDir: null,
  })
)

const { setState, getState, subscribe } = useDirectoryStore

// Module-level flag: set when move mode exits, consumed by the next click handler
// to suppress click events that are the tail end of a long-press-move gesture.
let _justExitedMove = false

export function consumeJustExitedMove(): boolean {
  if (_justExitedMove) {
    _justExitedMove = false
    return true
  }
  return false
}

// -----------------------------------------

export async function setRootDir(root: DirectoryEntity) {
  if (root.path === getState().root?.path) return

  const children = (await PlatformAPI.listDirectories(root.path))
  root.children = children
  setState((state) => ({ ...state, root }))
}

export async function setRootDirByPath(path: string) {
  if (path === getState().root?.path) return

  try {
    const root = getDirectoryFromPath(path)
    const children = (await PlatformAPI.listDirectories(root.path))
    root.children = children
    setState((state) => ({ ...state, root }))
    toggleSidebarExpanded(true)
    closeCurrentDoc()
  } catch (e) {
    console.error("setRootDirByPath: Failed to open directory:", path, e)
  }
}

export async function setFileByPath(path: string) {
  if (path === undefined) return
  const content = await PlatformAPI.readFile(path)
  if (content === undefined) {
    console.error("setFileByPath: Failed to read file:", path)
    return
  }
  setDocument(path, content)
  setRootDir(getParentDirectory(path))
}

export async function selectRootDir() {
  const root = (await PlatformAPI.selectDirectory())
  if (root !== undefined) {
    setState((state) => ({ ...state, root, children: root.children }))
    console.log("selectRootDir", root);
    closeCurrentDoc()
    toggleSidebarExpanded(true)
  } else {
    console.error("selectRootDir:", "打开文件夹失败！");
  }
}

export async function refreshRootDir() {
  if (getState().root === undefined)
    return
  // refresh children dir
  const children = (await PlatformAPI.listDirectories(getState().root!.path))
  const newRoot = {
    ...getState().root!, children,
  }
  setState((state) => ({ ...state, root: newRoot }))
}

export async function selectFile() {
  const file = await PlatformAPI.selectFile()
  if (file !== undefined) {
    const content = await PlatformAPI.readFile(file.path)
    if (content === undefined) {
      throw Error("selectFile: Failed to read file: " + file.path)
    }
    setDocument(file.path, content)
    setRootDir(getParentDirectory(file.path))
  }
}

export async function copyFileInPlace(path: string): Promise<string | undefined> {
  const parent = getParentDirectory(path)
  const cpoiedFile = `${getNameFromPath(path, false)} - copy.md`
  const res = await PlatformAPI.copyFile(path, `${parent.path}/${cpoiedFile}`)
  if (res) {
    refreshDirectory(getParentDirectory(path))
    return cpoiedFile
  }
  return undefined
}



export async function openDirectory(path: string) {
  try {
    if (getState().root == undefined) {
      console.error("No root dir:", path);
      return
    }

    const dirChildren = await PlatformAPI.listDirectories(path)
    const rootChildren = getState().root?.children || []
    const targetDir = findTargetDirRecursive(rootChildren, path)

    if (!targetDir) {
      console.error("Cannot found dir:", path);
      return
    }
    targetDir.children = dirChildren

    const newRoot: DirectoryEntity = {
      ...getState().root!,
      children: rootChildren,
    }

    setState((s) => ({ ...s, root: newRoot }))
  } catch (e) {
    console.error('Error fetching directory', e);
  }
}

export async function openFile(path: string) {
  if (!isMarkdownFile(path)) {
    return
  }
  const content = await PlatformAPI.readFile(path)
  if (content === undefined) {
    console.error("Error when reading file via IPC:", path);
    return
  }
  setDocument(path, content)
  // openDirectory(getParentDirectory(path).path)
}

export async function refreshDirectory(dir: DirectoryEntity) {
  // Fetch latest children from filesystem
  const result = await PlatformAPI.listDirectories(dir.path)
  const root = getState().root
  if (!root) return

  if (dir.path === root.path) {
    // Root: mutate in place so sibling DirItems keep their object reference
    root.children = result
    setState((s) => ({ ...s, root: { ...root } }))
  } else {
    // Non-root: find the directory in the tree and update its children in place
    const rootChildren = root.children || []
    const targetDir = findTargetDirRecursive(rootChildren, dir.path)
    if (!targetDir) {
      console.error("refreshDirectory: Cannot find dir:", dir.path)
      return
    }
    targetDir.children = result
    setState((s) => ({ ...s, root: { ...root, children: rootChildren } }))
  }
}

export async function createDirectory(base: DirectoryEntity, name: string): Promise<boolean> {
  let target = base.path + "/" + name
  const exist = await PlatformAPI.exists(target)
  if (exist) {
    console.error("已存在目录或文件：", target);
    return false
  }
  const res = await PlatformAPI.createDir(target)
  refreshDirectory(base)
  return res
}

export async function createFile(base: DirectoryEntity, name: string): Promise<boolean> {
  if (!isMarkdownFile(name)) {
    name += ".md"
  }
  let target = base.path + "/" + name
  const exist = await PlatformAPI.exists(target)
  if (exist) {
    console.error("已存在目录或文件：", target);
    return false
  }
  const res = await PlatformAPI.createFile(target)
  refreshDirectory(base)
  return res
}

export async function renameFile(entity: DirectoryEntity, newName: string) {
  const parent = getParentDirectory(entity.path)
  const res = await PlatformAPI.renameFile(entity.path, parent.path + "/" + newName)
  if (res) {
    refreshDirectory(parent)
  }
  return res
}

export async function renameDirectory(entity: DirectoryEntity, newName: string) {
  const parent = getParentDirectory(entity.path)
  const res = await PlatformAPI.renameDir(entity.path, parent.path + "/" + newName)
  if (res) {
    refreshDirectory(parent)
  }
  return res
}

export async function deleteDirectory(entity: DirectoryEntity) {
  const res = await PlatformAPI.deleteDir(entity.path)
  if (res) {
    refreshDirectory(getParentDirectory(entity.path))
    closeDocIfNotExist()
  }
  return res
}

export async function deleteFile(entity: DirectoryEntity) {
  const res = await PlatformAPI.deleteFile(entity.path)
  if (res) {
    refreshDirectory(getParentDirectory(entity.path))
    closeDocIfNotExist()
  }
  return res
}

// -----------------------------------------
// Selection & Move
// -----------------------------------------

export function setSelectedPath(path: string | null) {
  setState((state) => ({ ...state, selectedPath: path }))
}

// Long-press move mode
export function startMove(source: MoveSource) {
  _justExitedMove = false
  setState((state) => ({ ...state, moveSource: source, isMoveActive: true }))
}

export function clearMove() {
  _justExitedMove = true
  setState((state) => ({ ...state, moveSource: null, moveTargetPath: null, isMoveActive: false }))
}

export function setMoveTargetPath(path: string | null) {
  setState((state) => ({ ...state, moveTargetPath: path }))
}

export function setForceExpandDir(path: string | null) {
  setState((state) => ({ ...state, forceExpandDir: path }))
}

export async function moveEntity(sourcePath: string, targetDirPath: string): Promise<boolean> {
  try {
    const sourceName = getNameFromPath(sourcePath)
    const separator = targetDirPath.endsWith('/') || targetDirPath.endsWith('\\') ? '' : '/'
    const targetPath = targetDirPath + separator + sourceName

    const exists = await PlatformAPI.exists(targetPath)
    if (exists) return false

    const res = await PlatformAPI.moveDir(sourcePath, targetDirPath)
    if (res) {
      // Refresh both source parent (lost an item) and target (gained an item)
      const sourceParent = getParentDirectory(sourcePath)
      const targetDir: DirectoryEntity = {
        type: "dir", name: getNameFromPath(targetDirPath),
        path: targetDirPath, children: [],
      }
      await Promise.all([
        refreshDirectory(sourceParent),
        refreshDirectory(targetDir),
      ])
    }
    return res
  } catch (e) {
    console.error("moveEntity failed:", e)
    return false
  }
}

export async function moveEntityUpOneLevel(entity: DirectoryEntity): Promise<boolean> {
  const parent = getParentDirectory(entity.path)
  const grandParentPath = getParentDirectory(parent.path).path
  if (!grandParentPath) {
    console.error("Already at root level, cannot move up")
    return false
  }
  return moveEntity(entity.path, grandParentPath)
}

export default useDirectoryStore
import useDirectoryStore, { copyFileInPlace, openFile, refreshRootDir, moveEntityUpOneLevel } from "@/store/directory";
import { ContextMenu } from "@radix-ui/themes";
import { useState } from "react";
import { CreateDialog } from "./dialogs/CreateDialog";
import { RenameDialog } from "./dialogs/RenameDialog";
import { DeleteDialog } from "./dialogs/DeleteDialog";
import { PlatformAPI } from "@/ipc";
import { getParentDirectory } from "@/utils/path";
import { toast } from "sonner";
import React from "react";
// DirectoryEntity is globally declared in shared/entity.d.ts

type NonRootDirectoryMenuItemsProps = {
  entity: DirectoryEntity;
  onRename: () => void;
  onDelete: () => void;
  rootDirPath?: string;
}

function openInSystem(entity: DirectoryEntity) {
  if (entity.type === 'file')
    PlatformAPI.locateFile(entity.path);
  else
    PlatformAPI.locateFolder(entity.path);
}

function NonRootDirectoryMenuItems({ entity, onRename, onDelete, rootDirPath }: NonRootDirectoryMenuItemsProps) {
  const parentPath = getParentDirectory(entity.path).path;
  const canMoveUp = rootDirPath ? parentPath !== rootDirPath : true;

  async function handleCopy() {
    if (entity.type === 'file') {
      const destPath = await copyFileInPlace(entity.path)
      if (destPath) {
        toast.success("复制成功", { description: destPath });
      } else {
        toast.error("复制失败");
      }
    }
  }

  async function handleMoveUp() {
    const res = await moveEntityUpOneLevel(entity);
    if (res) {
      toast.success("已移动到上级目录");
    } else {
      toast.error("移动失败，目标可能已存在同名文件或目录");
    }
  }

  return (
    <>
      <ContextMenu.Item onClick={() => openFile(entity.path)}>打开</ContextMenu.Item>
      <ContextMenu.Item onClick={onRename}>重命名</ContextMenu.Item>
      {entity.type === 'file' && <ContextMenu.Item onClick={handleCopy}>创建副本</ContextMenu.Item>}
      {canMoveUp && <ContextMenu.Item onClick={handleMoveUp}>上移一层</ContextMenu.Item>}
      <ContextMenu.Item color="red" onClick={onDelete}>删除</ContextMenu.Item>
    </>
  )
}

export function DirectoryContextMenu({ children, entity }: { children: React.ReactNode, entity: DirectoryEntity }) {
  const rootDir = useDirectoryStore((state) => state.root)
  const isRoot = entity.path === rootDir?.path

  const [showDelete, setShowDelete] = useState(false)
  const [showRename, setShowRename] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [newItemType, setNewItemType] = useState<"dir" | "file">("dir")

  function handleCreateFile() {
    setNewItemType("file")
    setShowCreate(true)
  }

  function handleCreateDirectory() {
    setNewItemType("dir")
    setShowCreate(true)
  }

  return (
    <>
      <ContextMenu.Root>
        <ContextMenu.Trigger>{children}</ContextMenu.Trigger>
        <ContextMenu.Content onContextMenu={(e) => e.stopPropagation()}
          className="w-[11rem] max-w-[15rem]">
          <div className="line-clamp-1 text-xs text-ellipsis break-all py-1.5 px-3 mb-1 opacity-40 h-6">
            {entity.name}
          </div>
          {
            !isRoot &&
            <NonRootDirectoryMenuItems
              entity={entity}
              onRename={() => setShowRename(true)}
              onDelete={() => setShowDelete(true)}
              rootDirPath={rootDir?.path}
            />
          }
          <ContextMenu.Separator />

          <ContextMenu.Item onClick={handleCreateFile}>新建文件</ContextMenu.Item>
          <ContextMenu.Item onClick={handleCreateDirectory}>新建文件夹</ContextMenu.Item>

          <ContextMenu.Separator />

          <ContextMenu.Item onClick={() => openInSystem(entity)}>在文件管理器显示...</ContextMenu.Item>
          <ContextMenu.Item onClick={() => {
            // Copy path to clipboard for drag and drop
            navigator.clipboard.writeText(entity.path);
            toast.success("Path copied. You can now drag it onto another directory.");
          }}>复制路径（用于拖放）</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Root>


      <DeleteDialog show={showDelete} entity={entity} onOpenChange={setShowDelete} />
      <RenameDialog show={showRename} key={entity.path} entity={entity} onOpenChange={setShowRename} />
      <CreateDialog show={showCreate}
        newItemType={newItemType}
        entity={entity} onOpenChange={setShowCreate}
      />
    </>
  )
}
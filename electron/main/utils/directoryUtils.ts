import fs from 'fs';
import { join } from 'path';

export async function getChildrenDirectories(path: string): Promise<DirectoryEntity[]> {
  try {
    const childrenName: string[] = fs.readdirSync(path);
    const files: DirectoryEntity[] = []
    const dir: DirectoryEntity[] = []

    childrenName.map((child: string) => {
      const stat: fs.Stats = fs.statSync(`${path}/${child}`)
      const item: DirectoryEntity = {
        type: stat.isDirectory() ? 'dir' : 'file',
        name: child,
        path: join(path, child),
        children: [],
        createDate: stat.birthtimeMs,
        lastModifiedDate: stat.mtimeMs
      }
      if (stat.isDirectory()) {
        dir.push(item)
      } else {
        files.push(item)
      }
    })
    return [...dir, ...files]
  } catch (error) {
    console.error("getChildrenDirectories: Failed to read directory:", path, error)
    return []
  }
}

export function getFileNameFromPath(path: string): string {
  let pathParts = path.split("\\");
  if (pathParts.length === 0) {
    pathParts = path.split("/")
  }
  return pathParts[pathParts.length - 1];
}

export async function moveDirectory(sourcePath: string, targetDir: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    try {
      const sourceName = getFileNameFromPath(sourcePath);
      const targetPath = targetDir.endsWith('/') || targetDir.endsWith('\\') 
        ? targetDir + sourceName 
        : targetDir + '/' + sourceName;
      
      // If target exists, error
      if (fs.existsSync(targetPath)) {
        reject(false);
        return;
      }
      
      // Use fs.rename to move the directory
      fs.renameSync(sourcePath, targetPath);
      resolve(true);
    } catch (error) {
      reject(false);
    }
  });
}
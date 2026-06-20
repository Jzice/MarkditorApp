import { CliArgs, IPlatformAPI } from "shared/platform_api";
import { closeWindow, minimizeWindow, openDevTools, setMainWindowName, toggleMaximizeWindow } from "../main_window";
import fs from "fs"
import { dialog, shell } from "electron";
import { getChildrenDirectories, getFileNameFromPath, moveDirectory } from "../utils/directoryUtils";

export const apiHandlers: IPlatformAPI = {
  async selectFile(): Promise<DirectoryEntity | undefined> {
    const { canceled, filePaths } = await dialog.showOpenDialog({});
    if (!canceled) {
      const item = fs.statSync(filePaths[0]);

      return {
        type: "file",
        name: getFileNameFromPath(filePaths[0]),
        path: filePaths[0],
        size: item.size,
        children: [],
        createDate: item.birthtimeMs,
        lastModifiedDate: item.mtimeMs,
      };
    }
  },

  selectDirectory: async function (): Promise<DirectoryEntity | undefined> {
    const { canceled, filePaths } = await dialog.showOpenDialog({ properties: ["openDirectory"] });
    const path = filePaths[0];
    if (!canceled) {
      const item = fs.statSync(path);
      const children = await getChildrenDirectories(path);

      return {
        type: "dir",
        name: getFileNameFromPath(path),
        path,
        createDate: item.birthtimeMs,
        lastModifiedDate: item.mtimeMs,
        children,
      };
    }
  },

  async showSaveDialog(): Promise<string | undefined> {
    const { filePath } = await dialog.showSaveDialog({});
    if (!filePath) {
      return undefined;
    }
    return filePath!.endsWith("md") ? filePath! : filePath! + ".md";
  },

  async saveFile(path: string, content: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      try {
        fs.writeFileSync(path, content);
        resolve(true);
      } catch (error) {
        reject(false);
      }
    });
  },

  async getSystemInfo(): Promise<string> {
    return "Hello! This is electron.";
  },

  async openDevTools(): Promise<void> {
    openDevTools();
  },

  async listDirectories(path: string): Promise<(DirectoryEntity)[]> {
    return getChildrenDirectories(path);
  },


  ///////////////////////////////////
  // File Operation
  ///////////////////////////////////
  async readFile(path: string): Promise<string | undefined> {
    try {
      return fs.readFileSync(path, 'utf8');
    } catch (error) {
      console.error("cannot read file from: " + path, error);
      return undefined;
    }
  },

  createFile: function (path: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      try {
        fs.writeFileSync(path, "");
        resolve(true);
      } catch (error) {
        reject(false);
      }
    });
  },

  renameFile: function (oldPath: string, newPath: string): Promise<boolean> {
    return this.renameDir(oldPath, newPath);
  },

  deleteFile: function (path: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      try {
        fs.rmSync(path);
        resolve(true);
      } catch (error) {
        reject(false);
      }
    });
  },

  ///////////////////////////////////
  // Directory Operation
  ///////////////////////////////////
  createDir: async function (path: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      try {
        fs.mkdirSync(path);
        resolve(true);
      } catch (error) {
        reject(false);
      }
    });
  },

  deleteDir: async function (path: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      try {
        fs.rmdirSync(path, { recursive: true });
        resolve(true);
      } catch (error) {
        reject(false);
      }
    });
  },

  renameDir: function (oldPath: string, newPath: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      try {
        fs.renameSync(oldPath, newPath);
        resolve(true);
      }
      catch (error) {
        reject(false);
      }
    });
  },

  win: {
    close: function (): void {
      closeWindow();
    },

    minimize: function (): void {
      minimizeWindow();
    },

    toggleMaximize: function (): void {
      toggleMaximizeWindow();
    },

    onWillClose: function (callback: () => Promise<boolean>) {
      throw new Error("Method not implemented.");
    }
  },

  exists: async function (path: string): Promise<boolean> {
    try {
      return fs.existsSync(path);
    } catch {
      return false;
    }
  },

  openInBrowser: async function (url: string): Promise<void> {
    shell.openExternal(url);
  },
  os: {
    readCliArgs: function (): Promise<CliArgs> {
      // process.argv: [electron.exe, path-to-this-script, ...user-args]
      // User args start from index 2 (electron) or 1 (already parsed by second-instance)
      const userArgs = process.argv.slice(
        process.argv.length > 1 && process.argv[0].endsWith('electron.exe') ? 2 : 1
      );
      return Promise.resolve({ source: userArgs[0] });
    },
    setAsDefaultOpenApp: function (): Promise<boolean> {
      // TODO: Implement file association registration
      console.warn("setAsDefaultOpenApp not implemented for Electron");
      return Promise.resolve(false);
    }
  },
  copyFile: function (source: string, dest: string): Promise<boolean> {
    try {
      fs.copyFileSync(source, dest);
      return Promise.resolve(true);
    } catch (error) {
      console.error("copyFile failed:", error);
      return Promise.resolve(false);
    }
  },
  locateFile: function (filePath: string): void {
    shell.showItemInFolder(filePath);
  },
  locateFolder: function (folderPath: string): void {
    shell.openPath(folderPath);
  },

  moveDir: async function (sourcePath: string, targetDir: string): Promise<boolean> {
    return moveDirectory(sourcePath, targetDir);
  }
}
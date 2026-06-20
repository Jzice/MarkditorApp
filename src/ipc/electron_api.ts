import { CliArgs, IPlatformAPI } from "shared/platform_api";

export const ElectronAPI: IPlatformAPI = {
  async createDir(path: string): Promise<boolean> {
    return await window.__ElectronAPI__.createDir(path);
  },
  async createFile(path: string): Promise<boolean> {
    return await window.__ElectronAPI__.createFile(path);
  },
  async renameDir(oldPath: string, newPath: string): Promise<boolean> {
    return await window.__ElectronAPI__.renameDir(oldPath, newPath);
  },
  async renameFile(oldPath: string, newPath: string): Promise<boolean> {
    return await window.__ElectronAPI__.renameFile(oldPath, newPath);
  },
  async deleteDir(path: string): Promise<boolean> {
    return await window.__ElectronAPI__.deleteDir(path);
  },
  async deleteFile(path: string): Promise<boolean> {
    return await window.__ElectronAPI__.deleteFile(path);
  },

  async selectDirectory(): Promise<DirectoryEntity | undefined> {
    return await window.__ElectronAPI__.selectDirectory();
  },

  async selectFile(): Promise<DirectoryEntity | undefined> {
    // const filePath = await ipcRenderer.invoke(FileMethodChannels.ShowOpenFileDialog)
    return await window.__ElectronAPI__.selectFile();
  },

  async readFile(path: string): Promise<string | undefined> {
    return await window.__ElectronAPI__.readFile(path);
  },

  async listDirectories(path: string): Promise<DirectoryEntity[]> {
    return await window.__ElectronAPI__.listDirectories(path);
  },

  async showSaveDialog(): Promise<string | undefined> {
    return await window.__ElectronAPI__.showSaveDialog();
  },

  async saveFile(path: string, content: string): Promise<boolean> {
    return await window.__ElectronAPI__.saveFile(path, content);
  },

  async getSystemInfo(): Promise<any> {
    return await window.__ElectronAPI__.getSystemInfo();
  },

  async openDevTools(): Promise<void> {
    await window.__ElectronAPI__.openDevTools();
  },

  win: {
    close: function (): void {
      window.__ElectronAPI__.win.close();
    },
    minimize: function (): void {
      window.__ElectronAPI__.win.minimize();
    },
    toggleMaximize: function (): void {
      window.__ElectronAPI__.win.toggleMaximize();
    },
    onWillClose: function (callback: () => Promise<boolean>) {
      throw new Error("Method not implemented.");
    }
  },
  async exists(path: string): Promise<boolean> {
    return await window.__ElectronAPI__.exists(path);
  },
  async openInBrowser(url: string): Promise<void> {
    return await window.__ElectronAPI__.openInBrowser(url);
  },
  os: {
    async readCliArgs(): Promise<CliArgs> {
      return await window.__ElectronAPI__.os.readCliArgs();
    },
    async setAsDefaultOpenApp(): Promise<boolean> {
      return await window.__ElectronAPI__.os.setAsDefaultOpenApp();
    }
  },
  async copyFile(source: string, dest: string): Promise<boolean> {
    return await window.__ElectronAPI__.copyFile(source, dest);
  },
  async locateFile(filePath: string): Promise<void> {
    return await window.__ElectronAPI__.locateFile(filePath);
  },
  async locateFolder(folderPath: string): Promise<void> {
    return await window.__ElectronAPI__.locateFolder(folderPath);
  },
  async moveDir(sourcePath: string, targetDir: string): Promise<boolean> {
    return await window.__ElectronAPI__.moveDir(sourcePath, targetDir);
  }
}
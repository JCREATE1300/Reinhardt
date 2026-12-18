const { app, BrowserWindow, Menu, ipcMain, shell } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");

function getSavePaths() {
  const directory = path.join(app.getPath("documents"), "Overgeared Saves");
  return {
    directory,
    file: path.join(directory, "game-save.json"),
    backup: path.join(directory, "game-save.backup.json"),
    temporary: path.join(directory, "game-save.json.tmp"),
  };
}

ipcMain.handle("game-saves:load", async () => {
  const { file, backup } = getSavePaths();
  let primaryError = null;
  for (const [filePath, isBackup] of [[file, false], [backup, true]]) {
    try {
      const { size } = await fs.stat(filePath);
      if (size > 2 * 1024 * 1024) throw new Error("Save file is larger than the allowed limit.");
      const contents = await fs.readFile(filePath, "utf8");
      const data = JSON.parse(contents);
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Save file must contain a JSON object.");
      }
      return { data, restoredFromBackup: isBackup };
    } catch (error) {
      if (error.code === "ENOENT") continue;
      if (!isBackup) {
        primaryError = error;
        continue;
      }
      throw new Error(`Unable to read the game save or its backup: ${error.message}`);
    }
  }
  if (primaryError) throw new Error(`Unable to read the game save: ${primaryError.message}`);
  return null;
});

ipcMain.handle("game-saves:save", async (_event, data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid game save data.");
  }
  const contents = JSON.stringify(data);
  if (Buffer.byteLength(contents, "utf8") > 2 * 1024 * 1024) {
    throw new Error("Game save is larger than the allowed limit.");
  }

  const { directory, file, backup, temporary } = getSavePaths();
  await fs.mkdir(directory, { recursive: true });
  let previous;
  try {
    previous = await fs.readFile(file, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (previous !== undefined) {
    let previousData = null;
    try {
      previousData = JSON.parse(previous);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
    if (previousData && typeof previousData === "object" && !Array.isArray(previousData)) {
      await fs.copyFile(file, backup);
    }
  }
  try {
    await fs.writeFile(temporary, contents, { encoding: "utf8" });
    await fs.rename(temporary, file);
  } finally {
    await fs.rm(temporary, { force: true });
  }
  return { savedAt: data.savedAt };
});

ipcMain.handle("game-saves:location", () => getSavePaths().file);

ipcMain.handle("game-saves:open-folder", async () => {
  const { directory } = getSavePaths();
  await fs.mkdir(directory, { recursive: true });
  const error = await shell.openPath(directory);
  if (error) throw new Error(`Unable to open the save folder: ${error}`);
  return true;
});

ipcMain.on("game-saves:renderer-ready", (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (window) window.gameSaveRendererReady = true;
});

ipcMain.on("game-saves:close-ready", (event, saved) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (!window || window.isDestroyed()) return;
  if (saved !== true) {
    window.gameSaveCloseRequested = false;
    return;
  }
  window.gameSaveMayClose = true;
  window.close();
});

function createWindow() {
  const gamePath = path.join(
    __dirname,
    "overgeared_blacksmith_of_the_endless_raid.html",
  );
  const gameUrl = require("node:url").pathToFileURL(gamePath).href;
  const window = new BrowserWindow({
    show: false,
    fullscreen: true,
    frame: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, "knight helmet.ico"),
    backgroundColor: "#090b10",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  Menu.setApplicationMenu(null);
  window.setMenu(null);
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event, url) => {
    if (url !== gameUrl) event.preventDefault();
  });
  window.on("close", (event) => {
    if (window.gameSaveMayClose || !window.gameSaveRendererReady) return;
    event.preventDefault();
    if (window.gameSaveCloseRequested) return;
    window.gameSaveCloseRequested = true;
    window.webContents.send("game-saves:flush-before-close");
  });
  window.once("ready-to-show", () => window.show());
  window.loadURL(gameUrl);
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

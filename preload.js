const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("gameSaves", Object.freeze({
  load: () => ipcRenderer.invoke("game-saves:load"),
  save: (data) => ipcRenderer.invoke("game-saves:save", data),
  location: () => ipcRenderer.invoke("game-saves:location"),
  openFolder: () => ipcRenderer.invoke("game-saves:open-folder"),
  onCloseRequest: (callback) => {
    ipcRenderer.on("game-saves:flush-before-close", () => callback());
  },
  rendererReady: () => ipcRenderer.send("game-saves:renderer-ready"),
  closeReady: (saved) => ipcRenderer.send("game-saves:close-ready", saved),
}));

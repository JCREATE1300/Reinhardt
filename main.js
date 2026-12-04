const { app, BrowserWindow, Menu } = require("electron");
const path = require("node:path");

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
    backgroundColor: "#090b10",
    webPreferences: {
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

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// The desktop shell: the very same build the web serves, in a window, with native open and
// save dialogs instead of a file picker and a download. Nothing else is different.
const { app, BrowserWindow, dialog, ipcMain, shell } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");

function createWindow() {
    const window = new BrowserWindow({
        width: 1440,
        height: 920,
        minWidth: 900,
        minHeight: 600,
        title: "Standard Agent Visual Builder",
        webPreferences: {
            preload: path.join(__dirname, "preload.cjs"),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true
        }
    });

    // Links open in the person's browser, never inside the builder.
    window.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);

        return { action: "deny" };
    });

    window.webContents.on("will-navigate", event => event.preventDefault());

    if (process.env.VITE_DEV_SERVER_URL) {
        window.loadURL(process.env.VITE_DEV_SERVER_URL);
    } else {
        window.loadFile(path.join(__dirname, "..", "dist", "index.html"));
    }
}

const documentFilters = [
    { name: "Agent documents", extensions: ["json", "yaml", "yml"] },
    { name: "All files", extensions: ["*"] }
];

ipcMain.handle("document:open", async event => {
    const window = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(window, { properties: ["openFile"], filters: documentFilters });

    if (result.canceled || result.filePaths.length === 0) {
        return null;
    }

    const filePath = result.filePaths[0];

    return { name: path.basename(filePath), text: await fs.readFile(filePath, "utf8") };
});

ipcMain.handle("document:save", async (event, suggestedName, text) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showSaveDialog(window, { defaultPath: String(suggestedName) });

    if (result.canceled || !result.filePath) {
        return false;
    }

    await fs.writeFile(result.filePath, String(text), "utf8");

    return true;
});

app.whenReady().then(() => {
    createWindow();

    app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        app.quit();
    }
});

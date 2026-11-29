// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// The only door between the page and the machine: open a document, save a document.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("standardAgentDesktop", {
    openText: () => ipcRenderer.invoke("document:open"),
    saveText: (suggestedName, text) => ipcRenderer.invoke("document:save", suggestedName, text)
});

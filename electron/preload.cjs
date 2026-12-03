// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// The only doors between the page and the machine: open a document, save a document, and ask
// an agent host for its heartbeat or a run, answered as the host streams it.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("standardAgentDesktop", {
    openText: () => ipcRenderer.invoke("document:open"),
    saveText: (suggestedName, text) => ipcRenderer.invoke("document:save", suggestedName, text),
    agentHosts: {
        request: (request, listener) => {
            const id = crypto.randomUUID();
            const channel = `agentHost:${id}`;

            const onMessage = (_event, message) => {
                if (message.kind === "status") {
                    listener.onStatus(message.status);
                } else if (message.kind === "chunk") {
                    listener.onChunk(message.text);
                } else {
                    ipcRenderer.removeListener(channel, onMessage);
                    message.kind === "end" ? listener.onEnd() : listener.onError(message.message);
                }
            };

            ipcRenderer.on(channel, onMessage);
            ipcRenderer.send("agentHost:request", id, request);
        }
    }
});

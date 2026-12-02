// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { DesktopAgentHosts } from "../agentHosts/desktopAgentHostBroker";

export interface IFileBroker {
    openText(): Promise<{ name: string; text: string } | null>;
    saveText(suggestedName: string, text: string): Promise<boolean>;
}

interface DesktopBridge {
    agentHosts?: DesktopAgentHosts;
    openText(): Promise<{ name: string; text: string } | null>;
    saveText(suggestedName: string, text: string): Promise<boolean>;
}

declare global {
    interface Window {
        standardAgentDesktop?: DesktopBridge;
    }
}

// The desktop shell exposes native open and save dialogs through its preload bridge; the web
// falls back to a file picker and a download.
export class FileBroker implements IFileBroker {
    public openText(): Promise<{ name: string; text: string } | null> {
        if (window.standardAgentDesktop) {
            return window.standardAgentDesktop.openText();
        }

        return new Promise(resolve => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = ".json,.yaml,.yml,application/json";
            input.onchange = async () => {
                const file = input.files?.[0];
                resolve(file ? { name: file.name, text: await file.text() } : null);
            };
            input.click();
        });
    }

    public async saveText(suggestedName: string, text: string): Promise<boolean> {
        if (window.standardAgentDesktop) {
            return window.standardAgentDesktop.saveText(suggestedName, text);
        }

        const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = suggestedName;
        anchor.click();
        URL.revokeObjectURL(url);

        return true;
    }
}

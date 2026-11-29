// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
export interface IStorageBroker {
    selectItem(key: string): string | null;
    insertItem(key: string, value: string): void;
}

// The browser's local storage: a per-viewer convenience, so a draft survives a reload. It may
// be missing or refuse (private windows, blocked site data), and the builder works without it.
export class StorageBroker implements IStorageBroker {
    public selectItem(key: string): string | null {
        return globalThis.localStorage?.getItem(key) ?? null;
    }

    public insertItem(key: string, value: string): void {
        globalThis.localStorage?.setItem(key, value);
    }
}

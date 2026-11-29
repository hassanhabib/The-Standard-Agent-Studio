// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { IStorageBroker } from "../../../brokers/storages/storageBroker";

const draftKey = "standard-agent-visual-builder.draft";

export interface IDraftService {
    retrieveDraft(): string | null;
    saveDraft(text: string): void;
}

export class DraftService implements IDraftService {
    constructor(private readonly storageBroker: IStorageBroker) { }

    public retrieveDraft(): string | null {
        try {
            return this.storageBroker.selectItem(draftKey);
        } catch {
            return null;
        }
    }

    public saveDraft(text: string): void {
        try {
            this.storageBroker.insertItem(draftKey, text);
        } catch {
            // A draft is a convenience; a browser that refuses storage still builds agents.
        }
    }
}

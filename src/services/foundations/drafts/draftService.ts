// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { IStorageBroker } from "../../../brokers/storages/storageBroker";

export interface IDraftService {
    retrieveDraft(): string | null;
    saveDraft(text: string): void;
}

export class DraftService implements IDraftService {
    constructor(private readonly storageBroker: IStorageBroker) { }

    public retrieveDraft(): string | null {
        throw new Error("Not implemented");
    }

    public saveDraft(text: string): void {
        throw new Error("Not implemented");
    }
}

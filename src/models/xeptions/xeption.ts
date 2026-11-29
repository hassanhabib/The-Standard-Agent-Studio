// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// The Standard's exception model: a message, an optional inner cause, and a data bag of
// field -> reasons that validations fill before throwing once with everything they found.
export class Xeption extends Error {
    public readonly innerException?: Error;
    public readonly data: Map<string, string[]> = new Map();

    constructor(message: string, innerException?: Error) {
        super(message);
        this.name = new.target.name;
        this.innerException = innerException;
    }

    public upsertDataList(key: string, value: string): void {
        const values = this.data.get(key) ?? [];
        values.push(value);
        this.data.set(key, values);
    }

    public throwIfContainsErrors(): void {
        if (this.data.size > 0) {
            throw this;
        }
    }
}

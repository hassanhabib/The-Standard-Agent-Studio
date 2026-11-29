// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
export type CodeLanguage = "csharp" | "python";

export interface ICodeService {
    generateCode(documentJson: string, language: CodeLanguage): string;
}

// Code generation reaches no resource, so like ReturnService this foundation holds no broker.
export class CodeService implements ICodeService {
    public generateCode(documentJson: string, language: CodeLanguage): string {
        throw new Error("Not implemented");
    }
}

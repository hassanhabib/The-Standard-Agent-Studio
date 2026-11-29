// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { AgentDocument } from "../../../models/documents/agentDocument";
import type { ICodeService } from "../../foundations/codes/codeService";
import type { IDocumentSerializationService } from "../../foundations/documentSerializations/documentSerializationService";
import type { IDraftService } from "../../foundations/drafts/draftService";

export type ExportFormat = "json" | "yaml" | "csharp" | "python";

export interface IDocumentExchangeOrchestrationService {
    exportDocument(document: AgentDocument, format: ExportFormat): string;
    importDocument(text: string): AgentDocument;
    keepDraft(document: AgentDocument): void;
    retrieveDraft(): AgentDocument | null;
}

export class DocumentExchangeOrchestrationService implements IDocumentExchangeOrchestrationService {
    constructor(
        private readonly documentSerializationService: IDocumentSerializationService,
        private readonly codeService: ICodeService,
        private readonly draftService: IDraftService) { }

    public exportDocument(document: AgentDocument, format: ExportFormat): string {
        throw new Error("Not implemented");
    }

    public importDocument(text: string): AgentDocument {
        throw new Error("Not implemented");
    }

    public keepDraft(document: AgentDocument): void {
        throw new Error("Not implemented");
    }

    public retrieveDraft(): AgentDocument | null {
        throw new Error("Not implemented");
    }
}

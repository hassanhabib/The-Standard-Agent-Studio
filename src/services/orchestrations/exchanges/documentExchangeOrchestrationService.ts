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
        if (format === "json" || format === "yaml") {
            return this.documentSerializationService.serializeDocument(document, format);
        }

        const json = this.documentSerializationService.serializeDocument(document, "json");

        return this.codeService.generateCode(json, format);
    }

    public importDocument(text: string): AgentDocument {
        return this.documentSerializationService.deserializeDocument(text);
    }

    public keepDraft(document: AgentDocument): void {
        this.draftService.saveDraft(this.documentSerializationService.serializeDocument(document, "json"));
    }

    // A draft that no longer reads is dropped rather than shown: the builder starts fresh.
    public retrieveDraft(): AgentDocument | null {
        const draft = this.draftService.retrieveDraft();

        if (draft === null) {
            return null;
        }

        try {
            return this.documentSerializationService.deserializeDocument(draft);
        } catch {
            return null;
        }
    }
}

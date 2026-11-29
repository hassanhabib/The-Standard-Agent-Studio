// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { IYamlBroker } from "../../../brokers/serializations/yamlBroker";
import type { AgentDocument } from "../../../models/documents/agentDocument";

export type DocumentFormat = "json" | "yaml";

export interface IDocumentSerializationService {
    serializeDocument(document: AgentDocument, format: DocumentFormat): string;
    deserializeDocument(text: string): AgentDocument;
}

export class DocumentSerializationService implements IDocumentSerializationService {
    constructor(private readonly yamlBroker: IYamlBroker) { }

    public serializeDocument(document: AgentDocument, format: DocumentFormat): string {
        throw new Error("Not implemented");
    }

    public deserializeDocument(text: string): AgentDocument {
        throw new Error("Not implemented");
    }
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { IYamlBroker } from "../../../brokers/serializations/yamlBroker";
import type { AgentDocument } from "../../../models/documents/agentDocument";
import {
    DocumentSerializationValidationException,
    InvalidAgentDocumentTextException
} from "../../../models/documents/exceptions";

export type DocumentFormat = "json" | "yaml";

export interface IDocumentSerializationService {
    serializeDocument(document: AgentDocument, format: DocumentFormat): string;
    deserializeDocument(text: string): AgentDocument;
}

export class DocumentSerializationService implements IDocumentSerializationService {
    constructor(private readonly yamlBroker: IYamlBroker) { }

    public serializeDocument(document: AgentDocument, format: DocumentFormat): string {
        return format === "yaml"
            ? this.yamlBroker.stringifyYaml(document)
            : JSON.stringify(document, null, 2) + "\n";
    }

    // JSON is the document the libraries compose; YAML is read as its mirror, so either opens.
    public deserializeDocument(text: string): AgentDocument {
        const parsed = this.parse(text);

        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
            throw new DocumentSerializationValidationException(
                new InvalidAgentDocumentTextException(
                    "An agent document is one object, with one key per capability."));
        }

        return parsed as AgentDocument;
    }

    private parse(text: string): unknown {
        try {
            return JSON.parse(text);
        } catch {
            try {
                return this.yamlBroker.parseYaml(text);
            } catch (error) {
                throw new DocumentSerializationValidationException(
                    new InvalidAgentDocumentTextException(
                        "This is neither JSON nor YAML that can be read.", error as Error));
            }
        }
    }
}

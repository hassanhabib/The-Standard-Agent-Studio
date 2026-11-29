// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { IValidationBroker } from "../../../brokers/validations/validationBroker";
import type { AgentDocument } from "../../../models/documents/agentDocument";
import type { DocumentIssue } from "../../../models/documents/documentIssue";
import type { JsonSchema } from "../../../models/schemas/jsonSchema";

export interface IDocumentValidationService {
    validateDocument(schema: JsonSchema, document: AgentDocument): DocumentIssue[];
}

export class DocumentValidationService implements IDocumentValidationService {
    constructor(private readonly validationBroker: IValidationBroker) { }

    public validateDocument(schema: JsonSchema, document: AgentDocument): DocumentIssue[] {
        throw new Error("Not implemented");
    }
}

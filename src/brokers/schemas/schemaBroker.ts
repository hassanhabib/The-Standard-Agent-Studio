// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import agentDocumentSchema from "../../assets/agent-document.schema.json";
import type { JsonSchema } from "../../models/schemas/jsonSchema";

export interface ISchemaBroker {
    selectAgentDocumentSchema(): JsonSchema;
}

// The agent document's JSON Schema, as Standard.Agents.Host --schema emits it. Vendored, and
// checked against the reference implementation by the schema drift workflow.
export class SchemaBroker implements ISchemaBroker {
    public selectAgentDocumentSchema(): JsonSchema {
        return agentDocumentSchema as JsonSchema;
    }
}

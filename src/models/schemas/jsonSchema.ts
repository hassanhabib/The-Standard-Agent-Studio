// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// The slice of JSON Schema (draft 2020-12) the agent document is emitted in.
export interface JsonSchema {
    $schema?: string;
    title?: string;
    description?: string;
    type?: string;
    enum?: string[];
    const?: unknown;
    anyOf?: JsonSchema[];
    items?: JsonSchema;
    minItems?: number;
    properties?: Record<string, JsonSchema>;
    required?: string[];
    additionalProperties?: boolean;
    exclusiveMinimum?: number;
    examples?: unknown[];
}

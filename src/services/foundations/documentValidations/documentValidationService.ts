// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { ErrorObject } from "ajv";
import type { IValidationBroker } from "../../../brokers/validations/validationBroker";
import type { AgentDocument, JsonValue } from "../../../models/documents/agentDocument";
import type { DocumentIssue } from "../../../models/documents/documentIssue";
import type { JsonSchema } from "../../../models/schemas/jsonSchema";

export interface IDocumentValidationService {
    validateDocument(schema: JsonSchema, document: AgentDocument): DocumentIssue[];
}

const article: Record<string, string> = {
    string: "a string",
    array: "an array",
    object: "an object",
    boolean: "a boolean",
    integer: "a whole number",
    number: "a number"
};

// Validation that reads the way FromJson refuses: one issue per thing to fix, named by its key.
// A section accepts several shapes (a folder, or a list of folders), so the value is checked
// against the shape it chose rather than reported against every shape it did not.
export class DocumentValidationService implements IDocumentValidationService {
    constructor(private readonly validationBroker: IValidationBroker) { }

    public validateDocument(schema: JsonSchema, document: AgentDocument): DocumentIssue[] {
        return this.validateAgent(schema, document, "", undefined);
    }

    private validateAgent(
        schema: JsonSchema,
        document: unknown,
        path: string,
        ownerKey: string | undefined): DocumentIssue[] {
        if (!isPlainObject(document)) {
            return [issue(ownerKey, path, "An agent document is one JSON object.")];
        }

        const sections = schema.properties ?? {};

        return Object.entries(document).flatMap(([key, value]) => {
            const section = sections[key];

            return section
                ? this.validateValue(schema, ownerKey ?? key, key, section, value, `${path}/${key}`)
                : [issue(ownerKey ?? key, `${path}/${key}`,
                    `"${key}" is not a key of the agent document, so it refuses to compose.`)];
        });
    }

    private validateValue(
        schema: JsonSchema,
        ownerKey: string,
        sectionKey: string,
        node: JsonSchema,
        value: JsonValue,
        path: string): DocumentIssue[] {
        const shapes = node.anyOf ?? [node];
        const chosen = shapes.find(shape => matchesType(shape, value));

        if (!chosen) {
            const kinds = [...new Set(shapes.map(shape => article[shape.type ?? ""] ?? "a value"))];

            return [issue(ownerKey, path, `must be ${joinWithOr(kinds)}.`)];
        }

        if (chosen.type === "array" && Array.isArray(value)) {
            return this.validateEntries(schema, ownerKey, sectionKey, chosen, value, path);
        }

        return this.validationBroker
            .validate(chosen, value)
            .map(error => issue(ownerKey, path + error.instancePath, describe(error)));
    }

    private validateEntries(
        schema: JsonSchema,
        ownerKey: string,
        sectionKey: string,
        node: JsonSchema,
        entries: JsonValue[],
        path: string): DocumentIssue[] {
        if (node.minItems !== undefined && entries.length < node.minItems) {
            return [issue(ownerKey, path, "must have at least one entry.")];
        }

        return entries.flatMap((entry, index) => {
            const entryPath = `${path}/${index}`;

            // An inline fleet member is an agent document of its own (StandardAgent.FromJson
            // composes it), and a handoff calls it by its name.
            if (sectionKey === "agents" && isPlainObject(entry)) {
                const named = typeof entry.name === "string" && entry.name.trim() !== "";

                return [
                    ...(named ? [] : [issue(ownerKey, entryPath,
                        "An inline agent needs a \"name\", because a handoff calls agents by name.")]),
                    ...this.validateAgent(schema, entry, entryPath, ownerKey)
                ];
            }

            return node.items
                ? this.validateValue(schema, ownerKey, sectionKey, node.items, entry, entryPath)
                : [];
        });
    }
}

function issue(key: string | undefined, path: string, message: string): DocumentIssue {
    return key === undefined ? { path, message } : { key, path, message };
}

function isPlainObject(value: unknown): value is Record<string, JsonValue> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function matchesType(shape: JsonSchema, value: unknown): boolean {
    switch (shape.type) {
        case "string": return typeof value === "string";
        case "boolean": return typeof value === "boolean";
        case "integer": return Number.isInteger(value);
        case "number": return typeof value === "number";
        case "array": return Array.isArray(value);
        case "object": return isPlainObject(value);
        default: return true;
    }
}

function joinWithOr(kinds: string[]): string {
    return kinds.length <= 1
        ? kinds.join("")
        : `${kinds.slice(0, -1).join(", ")} or ${kinds[kinds.length - 1]}`;
}

function describe(error: ErrorObject): string {
    const params = error.params as Record<string, unknown>;

    switch (error.keyword) {
        case "required": return `needs "${params.missingProperty}".`;
        case "additionalProperties": return `has no "${params.additionalProperty}".`;
        case "exclusiveMinimum": return `must be greater than ${params.limit}.`;
        case "enum": return `must be one of ${(params.allowedValues as string[]).join(", ")}.`;
        case "const": return `can only be ${JSON.stringify(params.allowedValue)}.`;
        case "type": return `must be ${article[String(params.type)] ?? params.type}.`;
        case "minItems": return "must have at least one entry.";
        default: return `${error.message ?? "is not valid"}.`;
    }
}

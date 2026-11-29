// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { JsonValue } from "../../models/documents/agentDocument";
import type { JsonSchema } from "../../models/schemas/jsonSchema";

export const shapeLabels: Record<string, string> = {
    string: "Text",
    array: "List",
    object: "Settings",
    boolean: "On / off",
    integer: "Number",
    number: "Number"
};

export function shapesOf(schema: JsonSchema): JsonSchema[] {
    return schema.anyOf ?? [schema];
}

export function isPlainObject(value: unknown): value is Record<string, JsonValue> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function matchesShape(shape: JsonSchema, value: unknown): boolean {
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

// The value a shape starts from when a person switches to it or adds a capability.
export function defaultFor(shape: JsonSchema, example?: unknown): JsonValue {
    if (example !== undefined && matchesShape(shape, example)) {
        return structuredClone(example) as JsonValue;
    }

    switch (shape.type) {
        case "string": return shape.enum?.[0] ?? "";
        case "boolean": return shape.const === false ? false : true;
        case "integer":
        case "number": return 1;
        case "array": return shape.items ? [defaultFor(shapesOf(shape.items)[0])] : [];
        case "object": return Object.fromEntries((shape.required ?? []).map(name =>
            [name, defaultFor(shape.properties?.[name] ?? { type: "string" })]));
        default: return "";
    }
}

// A slot's one-line reading of its value.
export function summarize(value: JsonValue | undefined): string {
    if (value === undefined) {
        return "";
    }

    if (typeof value === "string") {
        return value;
    }

    if (typeof value === "boolean") {
        return value ? "on" : "off";
    }

    if (typeof value === "number") {
        return String(value);
    }

    if (Array.isArray(value)) {
        return value.every(entry => typeof entry === "string")
            ? value.join(", ")
            : `${value.length} ${value.length === 1 ? "entry" : "entries"}`;
    }

    if (value === null) {
        return "null";
    }

    const preferred = ["name", "model", "path", "endpointUrl", "command", "maxCostUsd", "maxTokens", "retries"];
    const key = preferred.find(candidate => candidate in value);

    return key ? `${key}: ${String(value[key])}` : `${Object.keys(value).length} settings`;
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor";
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import jsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";
import type { JsonSchema } from "../../models/schemas/jsonSchema";

// Monaco from the bundle, never from a CDN: the studio is local-first and runs offline.
self.MonacoEnvironment = {
    getWorker: (_: string, label: string) => (label === "json" ? new jsonWorker() : new editorWorker())
};

loader.config({ monaco });

export function configureAgentDocumentSchema(schema: JsonSchema): void {
    monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
        validate: true,
        allowComments: false,
        schemas: [{ uri: "https://standard.agents/agent-document.schema.json", fileMatch: ["agent.json"], schema }]
    });
}

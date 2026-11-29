// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import Editor from "@monaco-editor/react";
import { useEffect, useRef, useState } from "react";
import type { AgentDocument } from "../../models/documents/agentDocument";

interface JsonEditorProps {
    document: AgentDocument;
    onDocument: (document: AgentDocument) => void;
}

// agent.json, two ways: the map writes it, and what is typed here rebuilds the map as soon as
// it is an object again. While it is not, the map keeps the last document that was.
export function JsonEditor({ document, onDocument }: JsonEditorProps) {
    const serialized = JSON.stringify(document, null, 2);
    const [text, setText] = useState(serialized);
    const [error, setError] = useState<string | null>(null);
    const lastEmitted = useRef(serialized);

    useEffect(() => {
        if (serialized !== lastEmitted.current) {
            lastEmitted.current = serialized;
            setText(serialized);
            setError(null);
        }
    }, [serialized]);

    return (
        <div className="json-editor">
            <Editor
                path="agent.json"
                language="json"
                theme="vs-dark"
                value={text}
                options={{ minimap: { enabled: false }, fontSize: 12.5, scrollBeyondLastLine: false, tabSize: 2, automaticLayout: true }}
                onChange={next => {
                    const value = next ?? "";
                    setText(value);

                    try {
                        const parsed = JSON.parse(value) as unknown;

                        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
                            setError("An agent document is one JSON object.");

                            return;
                        }

                        setError(null);
                        lastEmitted.current = JSON.stringify(parsed, null, 2);
                        onDocument(parsed as AgentDocument);
                    } catch {
                        setError("Not JSON yet: the map shows the last document that was.");
                    }
                }} />
            {error && <p className="editor-error" role="status">{error}</p>}
        </div>
    );
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useState } from "react";
import type { ExportFormat } from "../../services/orchestrations/exchanges/documentExchangeOrchestrationService";

interface OutputPanelProps {
    render: (format: ExportFormat) => string;
    onSave: (format: ExportFormat) => void;
}

const formats: { format: ExportFormat; label: string }[] = [
    { format: "json", label: "agent.json" },
    { format: "yaml", label: "YAML" },
    { format: "csharp", label: "C#" },
    { format: "python", label: "Python" }
];

// The document as the libraries read it, and the code that composes it, always in step.
export function OutputPanel({ render, onSave }: OutputPanelProps) {
    const [format, setFormat] = useState<ExportFormat>("json");
    const [copied, setCopied] = useState(false);
    const text = render(format);

    return (
        <div className="output">
            <div className="tabs" role="tablist" aria-label="Output">
                {formats.map(each => (
                    <button
                        key={each.format}
                        type="button"
                        role="tab"
                        aria-selected={format === each.format}
                        className={format === each.format ? "tab on" : "tab"}
                        onClick={() => setFormat(each.format)}>
                        {each.label}
                    </button>
                ))}
            </div>
            <pre className="code" tabIndex={0}>{text}</pre>
            <div className="output-actions">
                <button type="button" onClick={async () => {
                    try {
                        await navigator.clipboard.writeText(text);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1500);
                    } catch {
                        setCopied(false);
                    }
                }}>{copied ? "Copied" : "Copy"}</button>
                <button type="button" onClick={() => onSave(format)}>Save</button>
            </div>
        </div>
    );
}

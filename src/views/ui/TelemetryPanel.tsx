// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useState } from "react";
import type { AgentDocument } from "../../models/documents/agentDocument";
import type { StudioMap } from "../../models/studios/studioMap";
import type { ExportFormat } from "../../services/orchestrations/exchanges/documentExchangeOrchestrationService";
import { OutputPanel } from "../components/OutputPanel";
import { JsonEditor } from "./JsonEditor";

interface TelemetryPanelProps {
    document: AgentDocument;
    map: StudioMap;
    onDocument: (document: AgentDocument) => void;
    render: (format: ExportFormat) => string;
    onSave: (format: ExportFormat) => void;
}

type Tab = "telemetry" | "json" | "export" | "issues";

export function TelemetryPanel({ document, map, onDocument, render, onSave }: TelemetryPanelProps) {
    const [tab, setTab] = useState<Tab>("json");
    const tabs: { id: Tab; label: string }[] = [
        { id: "telemetry", label: "Telemetry" },
        { id: "json", label: "agent.json" },
        { id: "export", label: "Export" },
        { id: "issues", label: `Issues${map.issues.length ? ` (${map.issues.length})` : ""}` }
    ];

    return (
        <aside className="panel" aria-label="Operation panel">
            <div className="panel-tabs" role="tablist">
                {tabs.map(each => (
                    <button key={each.id} type="button" role="tab" aria-selected={tab === each.id} className={tab === each.id ? "on" : ""} onClick={() => setTab(each.id)}>
                        {each.label}
                    </button>
                ))}
            </div>
            <div className="panel-body">
                {tab === "telemetry" && (
                    <div className="telemetry">
                        <h3>OPERATION TELEMETRY</h3>
                        {map.fogged
                            ? <p className="hint">Fog of war: build a Telemetry Radar or an Audit Archive to see the run move.</p>
                            : <p className="hint">The radar is up. Live events arrive here once the Studio host runs the agent.</p>}
                    </div>
                )}
                {tab === "json" && <JsonEditor document={document} onDocument={onDocument} />}
                {tab === "export" && <OutputPanel render={render} onSave={onSave} />}
                {tab === "issues" && (
                    map.issues.length === 0
                        ? <p className="hint ok">The document composes: no issues.</p>
                        : <ul className="issues">{map.issues.map((issue, index) => <li key={index}><code>{issue.path || "/"}</code> {issue.message}</li>)}</ul>
                )}
            </div>
            <form className="command" onSubmit={event => event.preventDefault()}>
                <textarea placeholder="Command the agent… (needs the Studio host)" disabled rows={2} />
                <button type="submit" disabled>Send</button>
            </form>
        </aside>
    );
}

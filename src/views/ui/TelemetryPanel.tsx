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
import type { TrafficStats } from "../engine/traffic";

interface TelemetryPanelProps {
    traffic: TrafficStats | null;
    document: AgentDocument;
    map: StudioMap;
    onDocument: (document: AgentDocument) => void;
    render: (format: ExportFormat) => string;
    onSave: (format: ExportFormat) => void;
    commandTarget: string | null;
    onCommand: (prompt: string) => void;
}

type Tab = "telemetry" | "json" | "export" | "issues";

export function TelemetryPanel({ traffic, document, map, onDocument, render, onSave, commandTarget, onCommand }: TelemetryPanelProps) {
    const [tab, setTab] = useState<Tab>("telemetry");
    const [command, setCommand] = useState("");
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
                        {traffic && !traffic.simulated
                            ? <p className="hint">Live: every event below is a frame an agent host streamed, in the order its loop decided it.</p>
                            : map.fogged
                            ? <p className="hint">Fog of war: build a Telemetry Radar or an Audit Archive to see the run move.</p>
                            : <p className="hint">Simulated turns, in the order the loop signals them. The Studio host replaces them with the real run.</p>}
                        <div className="traffic-totals">
                            <span><b>{traffic?.total ?? 0}</b> events</span>
                            <span className="out"><b>{traffic ? traffic.outboundPerSecond.toFixed(1) : "0.0"}</b> out/s</span>
                            <span className="in"><b>{traffic ? traffic.inboundPerSecond.toFixed(1) : "0.0"}</b> in/s</span>
                            <span className="denied"><b>{traffic?.denied ?? 0}</b> refused</span>
                            <span><b>{map.sources.length}</b> sources</span>
                        </div>
                        <ol className="feed">
                            {(traffic?.recent ?? []).map((entry, index) => (
                                <li key={`${entry.time}-${index}`} className={entry.denied ? "denied" : entry.direction}>
                                    <span className="arrow">{entry.denied ? "✕" : entry.direction === "out" ? "▲" : "▼"}</span>
                                    <span className="kind">{entry.kind}</span>
                                    <span className="text">{entry.label}</span>
                                </li>
                            ))}
                        </ol>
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
            {/* The agent this map designs, running for real on the host the Live Fleet names. */}
            <form className="command" onSubmit={event => { event.preventDefault(); onCommand(command); setCommand(""); }}>
                <textarea
                    aria-label="Command the agent"
                    placeholder={commandTarget ? `Command ${commandTarget}…` : "Command the agent… (watch its host in the Live Fleet first)"}
                    disabled={!commandTarget}
                    value={command}
                    onChange={event => setCommand(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === "Enter" && !event.shiftKey && command.trim()) {
                            event.preventDefault();
                            onCommand(command);
                            setCommand("");
                        }
                    }}
                    rows={2} />
                <button type="submit" disabled={!commandTarget || !command.trim()}>Send</button>
            </form>
        </aside>
    );
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useEffect, useMemo, useState } from "react";
import { createBuilderClient } from "../clients/builderClient";
import type { AgentDocument, JsonValue } from "../models/documents/agentDocument";
import { agentTemplates } from "../models/templates/agentTemplates";
import type { ExportFormat } from "../services/orchestrations/exchanges/documentExchangeOrchestrationService";
import { AnatomyCanvas, allSlots } from "./components/AnatomyCanvas";
import { IdentityInspector } from "./components/IdentityInspector";
import { Inspector } from "./components/Inspector";
import { OutputPanel } from "./components/OutputPanel";
import { Palette } from "./components/Palette";
import { ReadinessBar } from "./components/ReadinessBar";
import { defaultFor, shapesOf } from "./components/valueShapes";

const client = createBuilderClient();

const extensions: Record<ExportFormat, string> = { json: "agent.json", yaml: "agent.yaml", csharp: "Agent.cs", python: "agent.py" };

// The open agent is the root document, or an inline member of its fleet: a path of indexes
// into "agents" arrays, so a sub-agent is edited with the very same anatomy.
function documentAt(root: AgentDocument, path: number[]): AgentDocument {
    return path.reduce<AgentDocument>((document, index) => (document.agents as AgentDocument[])[index], root);
}

function replaceAt(root: AgentDocument, path: number[], next: AgentDocument): AgentDocument {
    if (path.length === 0) {
        return next;
    }

    const [index, ...rest] = path;
    const members = [...(root.agents as AgentDocument[])];
    members[index] = replaceAt(members[index], rest, next);

    return { ...root, agents: members };
}

export function App() {
    const [root, setRoot] = useState<AgentDocument>(() => client.exchanges.retrieveDraft() ?? agentTemplates[0].document);
    const [path, setPath] = useState<number[]>([]);
    const [selectedKey, setSelectedKey] = useState<string | null>(null);
    const [draggingKey, setDraggingKey] = useState<string | null>(null);
    const [panel, setPanel] = useState<"inspect" | "document" | "issues">("document");
    const [notice, setNotice] = useState<string | null>(null);

    const document = documentAt(root, path);
    const anatomy = useMemo(() => client.anatomies.describeAnatomy(document), [document]);
    const rootIssues = useMemo(() => client.anatomies.describeAnatomy(root).issues, [root]);
    const selected = allSlots(anatomy).find(slot => slot.capability.key === selectedKey);

    useEffect(() => client.exchanges.keepDraft(root), [root]);

    const change = (key: string, value: JsonValue | undefined) => {
        setRoot(current => {
            const { [key]: _previous, ...rest } = documentAt(current, path);

            return replaceAt(current, path, value === undefined ? rest : { ...rest, [key]: value });
        });
    };

    const add = (key: string) => {
        const slot = allSlots(anatomy).find(candidate => candidate.capability.key === key);

        if (slot && !slot.present) {
            change(key, defaultFor(shapesOf(slot.capability.schema)[0], slot.capability.example));
        }

        setSelectedKey(slot?.capability.companionOf ?? key);
        setPanel("inspect");
    };

    const select = (key: string) => {
        setSelectedKey(key);
        setPanel("inspect");
    };

    const start = (next: AgentDocument) => {
        setRoot(next);
        setPath([]);
        setSelectedKey(null);
        setPanel("document");
    };

    const open = async () => {
        try {
            const file = await client.files.openText();

            if (file) {
                start(client.exchanges.importDocument(file.text));
                setNotice(`Opened ${file.name}.`);
            }
        } catch (error) {
            setNotice((error as { innerException?: Error }).innerException?.message ?? "That file could not be opened.");
        }
    };

    const save = async (format: ExportFormat) => {
        const saved = await client.files.saveText(extensions[format], client.exchanges.exportDocument(root, format));
        setNotice(saved ? `Saved ${extensions[format]}.` : null);
    };

    const crumbs = [root, ...path.map((_, depth) => documentAt(root, path.slice(0, depth + 1)))];

    return (
        <div className="app">
            <header className="topbar">
                <div className="brand">
                    <span className="logo" aria-hidden="true" />
                    <h1>Standard Agent Visual Builder</h1>
                </div>
                <nav className="crumbs" aria-label="Agent path">
                    {crumbs.map((each, depth) => (
                        <button key={depth} type="button" className="crumb" disabled={depth === path.length}
                            onClick={() => { setPath(path.slice(0, depth)); setSelectedKey(null); }}>
                            {typeof each.name === "string" && each.name ? each.name : depth === 0 ? "agent" : "sub-agent"}
                        </button>
                    ))}
                </nav>
                <div className="actions">
                    <select aria-label="Start from" value="" onChange={event => {
                        const template = agentTemplates.find(each => each.name === event.target.value);

                        if (template) {
                            start(structuredClone(template.document));
                        }
                    }}>
                        <option value="" disabled>New from…</option>
                        {agentTemplates.map(each => <option key={each.name} value={each.name}>{each.name}: {each.description}</option>)}
                    </select>
                    <button type="button" onClick={open}>Open</button>
                    <button type="button" className="primary" onClick={() => save("json")}>Save agent.json</button>
                </div>
            </header>

            <ReadinessBar readiness={anatomy.readiness} />

            <main className="workspace">
                <Palette anatomy={anatomy} onAdd={add} onDragKey={setDraggingKey} />
                <AnatomyCanvas anatomy={anatomy} selectedKey={selectedKey} draggingKey={draggingKey} onSelect={select} onAdd={add} />
                <aside className="side">
                    <div className="tabs" role="tablist" aria-label="Panel">
                        <button type="button" role="tab" aria-selected={panel === "inspect"} className={panel === "inspect" ? "tab on" : "tab"} onClick={() => setPanel("inspect")}>Inspect</button>
                        <button type="button" role="tab" aria-selected={panel === "document"} className={panel === "document" ? "tab on" : "tab"} onClick={() => setPanel("document")}>Document</button>
                        <button type="button" role="tab" aria-selected={panel === "issues"} className={panel === "issues" ? "tab on" : "tab"} onClick={() => setPanel("issues")}>
                            Issues{rootIssues.length > 0 && <span className="badge">{rootIssues.length}</span>}
                        </button>
                    </div>
                    {panel === "inspect" && (
                        selected && selected.capability.nature !== "Identity"
                            ? <Inspector slot={selected} onChange={change} onOpenAgent={index => { setPath([...path, index]); setSelectedKey(null); }} />
                            : <IdentityInspector anatomy={anatomy} onChange={change} />
                    )}
                    {panel === "document" && (
                        <OutputPanel render={format => client.exchanges.exportDocument(root, format)} onSave={save} />
                    )}
                    {panel === "issues" && (
                        rootIssues.length === 0
                            ? <p className="hint ok">The document composes: no issues.</p>
                            : (
                                <ul className="issues">
                                    {rootIssues.map((issue, index) => <li key={index}><code>{issue.path || "/"}</code> {issue.message}</li>)}
                                </ul>
                            )
                    )}
                </aside>
            </main>

            {notice && <div className="notice" role="status" onClick={() => setNotice(null)}>{notice}</div>}
        </div>
    );
}

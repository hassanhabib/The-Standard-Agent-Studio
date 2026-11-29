// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useEffect, useMemo, useState } from "react";
import { createStudioClient } from "../clients/builderClient";
import type { AgentDocument } from "../models/documents/agentDocument";
import type { ExportFormat } from "../services/orchestrations/exchanges/documentExchangeOrchestrationService";
import { defaultFor, shapesOf } from "./components/valueShapes";
import { documentAt, useStudioStore } from "./state/useStudioStore";
import { BuildSidebar } from "./ui/BuildSidebar";
import { MapView } from "./ui/MapView";
import { configureAgentDocumentSchema } from "./ui/monacoSetup";
import { TelemetryPanel } from "./ui/TelemetryPanel";
import { TopHud } from "./ui/TopHud";
import { TriadDrawer } from "./ui/TriadDrawer";
import type { TrafficStats } from "./engine/traffic";
import { agentTemplates } from "../models/templates/agentTemplates";

const client = createStudioClient();
configureAgentDocumentSchema(client.schema);

const fileNames: Record<ExportFormat, string> = { json: "agent.json", yaml: "agent.yaml", csharp: "Agent.cs", python: "agent.py" };

export function App() {
    const { root, path, selectedKey, placingKey, draggingKey, simulate, setRoot, setCapability, replaceCurrent, openAgent, closeTo, select, startPlacing, setDragging, setSimulate } = useStudioStore();
    const [notice, setNotice] = useState<string | null>(null);
    const [traffic, setTraffic] = useState<TrafficStats | null>(null);

    useEffect(() => {
        const draft = client.exchanges.retrieveDraft();

        if (draft) {
            setRoot(draft);
        }
    }, [setRoot]);

    useEffect(() => client.exchanges.keepDraft(root), [root]);

    useEffect(() => {
        if (!notice) {
            return;
        }

        const timer = window.setTimeout(() => setNotice(null), 6000);

        return () => window.clearTimeout(timer);
    }, [notice]);

    const document = documentAt(root, path);
    const map = useMemo(() => client.studio.describeMap(document), [document]);
    const all = [map.hq, ...map.buildings];
    const selected = all.find(building => building.capability.key === selectedKey);
    const unknownKeys = map.issues.filter(issue => issue.message.includes("is not a key of the agent document"));

    const build = (key: string) => {
        const building = all.find(each => each.capability.key === key);

        if (building && !building.present) {
            setCapability(key, defaultFor(shapesOf(building.capability.schema)[0], building.capability.example));
        }

        select(key);
    };

    const tap = (key: string) => {
        if (placingKey === key) {
            build(key);
        } else {
            select(key);
        }
    };

    const save = async (format: ExportFormat) => {
        const saved = await client.files.saveText(fileNames[format], client.exchanges.exportDocument(root, format));
        setNotice(saved ? `Saved ${fileNames[format]}.` : null);
    };

    const open = async () => {
        try {
            const file = await client.files.openText();

            if (file) {
                setRoot(client.exchanges.importDocument(file.text));
                setNotice(`Opened ${file.name}.`);
            }
        } catch (error) {
            setNotice((error as { innerException?: Error }).innerException?.message ?? "That file could not be opened.");
        }
    };

    const crumbs = [root, ...path.map((_, depth) => documentAt(root, path.slice(0, depth + 1)))]
        .map((each: AgentDocument, depth) => (typeof each.name === "string" && each.name ? each.name : depth === 0 ? "agent" : "sub-agent"));

    return (
        <div className="studio">
            <TopHud
                document={document}
                map={map}
                crumbs={crumbs}
                onCrumb={closeTo}
                onOpen={open}
                onExport={() => save("json")}
                onReset={() => { setRoot({}); setNotice("Back to the empty seed."); }}
                scenarios={agentTemplates.map(template => template.name)}
                onScenario={name => {
                    const template = agentTemplates.find(each => each.name === name);

                    if (template) {
                        setRoot(structuredClone(template.document));
                        setNotice(`${template.name}: ${template.description}`);
                    }
                }}
                simulate={simulate}
                onSimulate={setSimulate}
                traffic={traffic} />

            {unknownKeys.length > 0 && (
                <div className="banner" role="alert">
                    agent.json will not compose: {unknownKeys.map(issue => <code key={issue.path}>{issue.path.slice(1)}</code>)} is not a key the agent knows.
                </div>
            )}

            <main className="battlefield">
                <BuildSidebar map={map} placingKey={placingKey} onChoose={key => (placingKey === key ? build(key) : startPlacing(key))} onSelect={select} onDragging={setDragging} />
                <div className="theatre">
                    <MapView
                        map={map}
                        selectedKey={selectedKey}
                        placingKey={placingKey}
                        draggingKey={draggingKey}
                        simulate={simulate}
                        onBuildingTap={tap}
                        onDropBuilding={key => { build(key); setDragging(null); }}
                        onRefusedDrop={(key, sector) => {
                            const building = all.find(each => each.capability.key === key);
                            setDragging(null);
                            setNotice(building
                                ? `${building.capability.building} belongs in the ${building.capability.nature === "Identity" ? "centre" : `${building.capability.nature} district`}, not ${sector === "Centre" ? "the centre" : `the ${sector} district`}.`
                                : null);
                        }}
                        onOpenAgent={index => {
                            if (Array.isArray(document.agents) && typeof document.agents[index] === "object") {
                                openAgent(index);
                            } else {
                                setNotice("That member lives in its own file. Open the file to step inside it.");
                            }
                        }}
                        onTraffic={setTraffic} />
                    {placingKey && (
                        <div className="placing-hint" role="status">
                            Click the glowing slot to build, or choose it again in the panel. <button type="button" onClick={() => startPlacing(null)}>Cancel</button>
                        </div>
                    )}
                    {selected && (
                        <TriadDrawer
                            key={selected.capability.key}
                            building={selected}
                            onChange={setCapability}
                            onOpenAgent={openAgent}
                            onClose={() => select(null)} />
                    )}
                </div>
                <TelemetryPanel
                    traffic={traffic}
                    document={document}
                    map={map}
                    onDocument={replaceCurrent}
                    render={format => client.exchanges.exportDocument(root, format)}
                    onSave={save} />
            </main>

            {notice && <div className="notice" role="status" onClick={() => setNotice(null)}>{notice}</div>}
        </div>
    );
}

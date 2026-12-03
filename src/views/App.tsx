// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useEffect, useMemo, useRef, useState } from "react";
import { createStudioClient } from "../clients/builderClient";
import type { AgentDocument, JsonValue } from "../models/documents/agentDocument";
import type { ExportFormat } from "../services/orchestrations/exchanges/documentExchangeOrchestrationService";
import { defaultFor, shapesOf } from "./components/valueShapes";
import { documentAt, placeKey, useStudioStore } from "./state/useStudioStore";
import { BuildSidebar } from "./ui/BuildSidebar";
import { MapView } from "./ui/MapView";
import { configureAgentDocumentSchema } from "./ui/monacoSetup";
import { TelemetryPanel } from "./ui/TelemetryPanel";
import { TopHud } from "./ui/TopHud";
import { TriadDrawer } from "./ui/TriadDrawer";
import type { TrafficStats } from "./engine/traffic";
import { describeMissions } from "./game/missions";
import { isMuted, play, setMuted } from "./game/sound";
import { FleetPanel } from "./ui/FleetPanel";
import { checkMember, runMember, useFleetRuns } from "./state/useFleetRuns";
import { MissionTracker } from "./ui/MissionTracker";
import { agentTemplates } from "../models/templates/agentTemplates";
import { DepotDialog } from "./ui/DepotDialog";
import { SourceCard } from "./ui/SourceCard";

// How long a building takes to rise on the map; the cheers wait for it to finish.
const buildMs = 1800;

// Capabilities that come in numbers: each drop adds another depot rather than a second copy.
const repeatable = new Set(["skills", "mcp"]);

const client = createStudioClient();
configureAgentDocumentSchema(client.schema);

// The draft is read once, before the first render, so the first save can never overwrite it
// with the empty seed (React runs effects twice in development).
const draft = client.exchanges.retrieveDraft();

if (draft) {
    useStudioStore.getState().setRoot(draft);
}

const fileNames: Record<ExportFormat, string> = { json: "agent.json", yaml: "agent.yaml", csharp: "Agent.cs", python: "agent.py" };

export function App() {
    const { root, path, selectedKey, placingKey, draggingKey, simulate, live, setLive, fleet, setFleet, setRoot, setCapability, replaceCurrent, openAgent, closeTo, select, startPlacing, setDragging, setSimulate,
        selectedSource, selectSource, appendEntry, removeEntry, layout, moveTo, resetLayout } = useStudioStore();
    const [depotDraft, setDepotDraft] = useState<"skills" | "mcp" | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [traffic, setTraffic] = useState<TrafficStats | null>(null);
    const [testing, setTesting] = useState(false);

    useEffect(() => client.exchanges.keepDraft(root), [root]);

    useEffect(() => {
        if (!notice) {
            return;
        }

        const timer = window.setTimeout(() => setNotice(null), 6000);

        return () => window.clearTimeout(timer);
    }, [notice]);

    const document = documentAt(root, path);
    const map = useMemo(() => client.studio.describeMap(document, fleet), [document, fleet]);
    const all = [map.hq, ...map.buildings];
    const latestMap = useRef(map);
    latestMap.current = map;
    const primary = fleet.find(member => member.primary) ?? null;

    // The command box: one real run on the agent this map designs.
    const command = (prompt: string) => {
        if (!primary || !prompt.trim()) {
            return;
        }

        setLive(true);
        void runMember(client.runs, primary, prompt, () => latestMap.current);
    };

    // Play / Test: every watched agent is checked for a heartbeat, then asked one real prompt,
    // and the Studio says how many answered.
    const playTest = async () => {
        setTesting(true);
        setLive(true);
        await Promise.all(fleet.map(member => checkMember(client.runs, member)));
        const alive = fleet.filter(member => useFleetRuns.getState().statuses[member.id]?.state === "alive");
        await Promise.all(alive.map(member => runMember(client.runs, member, "Reply with one word: ready.", () => latestMap.current)));
        const answered = alive.filter(member => useFleetRuns.getState().statuses[member.id]?.state === "answered").length;
        setTesting(false);
        setNotice(`Play / Test: ${answered} of ${fleet.length} ${fleet.length === 1 ? "agent" : "agents"} answered a real run${answered < fleet.length ? "; the Live Fleet says why the others did not" : ""}.`);
    };
    const selected = all.find(building => building.capability.key === selectedKey);
    const objectives = useMemo(() => describeMissions(map), [map]);
    const [banner, setBanner] = useState<{ title: string; sub: string; key: number } | null>(null);
    const [muted, setMutedState] = useState(isMuted());
    const before = useRef<{ path: string; built: Set<string>; done: Set<string>; tier?: string } | null>(null);

    // The game's feedback: a sound when a building lands or is scrapped, a toast when an
    // objective is met, and a banner when the agent reaches a new tier. A whole new document
    // (a scenario, an opened file, another fleet member) resets the score without fanfare.
    useEffect(() => {
        const built = new Set([map.hq, ...map.buildings].filter(each => each.present).map(each => each.capability.key));
        const done = new Set(objectives.filter(each => each.done).map(each => each.id));
        const tier = map.readiness.highest;
        const previous = before.current;
        const pathKey = path.join("/");
        before.current = { path: pathKey, built, done, tier };

        if (!previous || previous.path !== pathKey || Math.abs(built.size - previous.built.size) > 2) {
            return;
        }

        const raised = [...built].some(key => !previous.built.has(key));
        const landed = raised ? buildMs : 0;

        if (raised) {
            play("build");
            play("construct");
            window.setTimeout(() => play("online"), buildMs);
        } else if ([...previous.built].some(key => !built.has(key))) {
            play("scrap");
        }

        const order = ["Core", "Reliable", "Enterprise", "Critical"];

        if (tier && order.indexOf(tier) > order.indexOf(previous.tier ?? "")) {
            window.setTimeout(() => {
                play("tier");
                setBanner({ title: `${tier.toUpperCase()} TIER`, sub: tier === "Core" ? "The agent is alive." : "The agent has grown.", key: Date.now() });
            }, landed + 250);

            return;
        }

        const fresh = objectives.find(each => each.done && !previous.done.has(each.id));

        if (fresh) {
            window.setTimeout(() => {
                play("objective");
                setNotice(`Objective complete: ${fresh.title}`);
            }, landed + 200);
        }
    }, [map, objectives, path]);

    useEffect(() => {
        if (!banner) {
            return;
        }

        const timer = window.setTimeout(() => setBanner(null), 2600);

        return () => window.clearTimeout(timer);
    }, [banner]);

    const prefix = placeKey(path, "");
    const here = useMemo(() => Object.fromEntries(Object.entries(layout)
        .filter(([key]) => key.startsWith(prefix))
        .map(([key, point]) => [key.slice(prefix.length), point])), [layout, prefix]);
    const source = map.sources.find(each => each.id === selectedSource) ?? null;
    const ownerOf = (key: string) => all.find(each => each.capability.key === key);

    const demolishBuilding = (key: string) => {
        const building = ownerOf(key);

        if (building && building.present && key !== "brain") {
            setCapability(key, undefined);
            building.companions.forEach(companion => setCapability(companion.capability.key, undefined));
            select(null);
        }
    };

    // Taking down one depot removes its one entry; an outpost that is the whole value (a
    // memory file, an audit sink) takes its building with it. Models belong to their building.
    const demolishSource = source && source.kind !== "model"
        ? () => {
            if (source.entryIndex !== undefined) {
                removeEntry(source.ownerKey, source.entryIndex);
            } else if (source.kind === "agent" && source.agentIndex !== undefined && Array.isArray(document.agents)) {
                removeEntry("agents", source.agentIndex);
            } else {
                demolishBuilding(source.ownerKey);
            }

            selectSource(null);
            play("scrap");
        }
        : null;

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;

            if (target && (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable || target.closest(".monaco-editor"))) {
                return;
            }

            if (event.key === "Delete" || event.key === "Backspace") {
                if (demolishSource) {
                    demolishSource();
                } else if (selectedKey) {
                    demolishBuilding(selectedKey);
                }
            } else if (event.key === "Escape") {
                select(null);
                selectSource(null);
            }
        };

        window.addEventListener("keydown", onKey);

        return () => window.removeEventListener("keydown", onKey);
    });

    const unknownKeys = map.issues.filter(issue => issue.message.includes("is not a key of the agent document"));

    const build = (key: string) => {
        const building = all.find(each => each.capability.key === key);

        if (building && building.present && repeatable.has(key)) {
            setDepotDraft(key as "skills" | "mcp");

            return;
        }

        if (building && !building.present) {
            setCapability(key, defaultFor(shapesOf(building.capability.schema)[0], building.capability.example));
            // The player watches it rise; the settings open with a click once it stands.
            select(null);

            return;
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
                live={live}
                onSimulate={setSimulate}
                muted={muted}
                onMute={value => { setMuted(value); setMutedState(value); }}
                traffic={traffic}
                fleetSize={fleet.length}
                testing={testing}
                onPlay={() => void playTest()} />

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
                        live={live}
                        selectedSource={selectedSource}
                        layout={here}
                        onSourceTap={selectSource}
                        onMove={(place, point) => { moveTo(place, point); play("snap"); }}
                        onBuildingTap={tap}
                        onDropBuilding={key => { build(key); setDragging(null); }}
                        onRefusedDrop={(key, sector) => {
                            const building = all.find(each => each.capability.key === key);
                            setDragging(null);
                            play("refused");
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
                    <MissionTracker objectives={objectives} />
                    <FleetPanel fleet={fleet} map={map} live={live} runs={client.runs} onFleet={setFleet} onLive={setLive} />
                    {Object.keys(here).length > 0 && (
                        <button type="button" className="reset-layout" onClick={resetLayout} title="Put every building back where the layout places it">Reset layout</button>
                    )}
                    {source && (
                        <SourceCard
                            key={source.id}
                            source={source}
                            building={ownerOf(source.ownerKey)?.capability.building ?? source.kind}
                            onConfigure={() => select(source.ownerKey)}
                            onDemolish={demolishSource}
                            onClose={() => selectSource(null)} />
                    )}
                    {depotDraft && (
                        <DepotDialog
                            kind={depotDraft}
                            count={map.sources.filter(each => each.ownerKey === depotDraft).length}
                            onCancel={() => setDepotDraft(null)}
                            onBuild={(entry: JsonValue) => {
                                appendEntry(depotDraft, entry);
                                setDepotDraft(null);
                                play("build");
                                play("construct");
                                window.setTimeout(() => play("online"), buildMs);
                            }} />
                    )}
                    {banner && (
                        <div key={banner.key} className="tier-banner" role="status">
                            <span className="tier-banner-title">{banner.title}</span>
                            <span className="tier-banner-sub">{banner.sub}</span>
                        </div>
                    )}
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
                    onSave={save}
                    commandTarget={primary?.name ?? null}
                    onCommand={command} />
            </main>

            {notice && <div className="notice" role="status" onClick={() => setNotice(null)}>{notice}</div>}
        </div>
    );
}

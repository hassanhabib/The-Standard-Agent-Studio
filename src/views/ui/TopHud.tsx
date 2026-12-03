// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { AgentDocument } from "../../models/documents/agentDocument";
import type { StudioMap } from "../../models/studios/studioMap";
import type { TrafficStats } from "../engine/traffic";

interface TopHudProps {
    document: AgentDocument;
    map: StudioMap;
    crumbs: string[];
    onCrumb: (depth: number) => void;
    onOpen: () => void;
    onExport: () => void;
    onReset: () => void;
    scenarios: string[];
    onScenario: (name: string) => void;
    simulate: boolean;
    live: boolean;
    onSimulate: (simulate: boolean) => void;
    traffic: TrafficStats | null;
    muted: boolean;
    onMute: (muted: boolean) => void;
    fleetSize: number;
    testing: boolean;
    onPlay: () => void;
}

function numberAt(value: unknown, key: string): number | undefined {
    if (typeof value === "object" && value !== null && key in value) {
        const found = (value as Record<string, unknown>)[key];

        return typeof found === "number" ? found : undefined;
    }

    return undefined;
}

export function TopHud({ document, map, crumbs, onCrumb, onOpen, onExport, onReset, scenarios, onScenario, simulate, live, onSimulate, traffic, muted, onMute, fleetSize, testing, onPlay }: TopHudProps) {
    const tier = map.readiness.highest;
    const maxCost = numberAt(document.budget, "maxCostUsd");
    const maxTurns = typeof document.maxTurns === "number" ? document.maxTurns : undefined;

    return (
        <header className="hud">
            <div className="hud-left">
                <span className="emblem" aria-hidden="true" />
                <div className="title">
                    <strong>THE STANDARD AGENT</strong>
                    <nav className="crumbs" aria-label="Agent path">
                        {crumbs.map((crumb, depth) => (
                            <button key={depth} type="button" disabled={depth === crumbs.length - 1} onClick={() => onCrumb(depth)}>{crumb}</button>
                        ))}
                    </nav>
                </div>
                <span className={tier ? `tier tier-${tier.toLowerCase()}` : "tier"} title="Configuration tier, from the conformance profiles. The conformance runner certifies it.">
                    {tier ? `${tier.toUpperCase()} TIER` : "EMPTY SEED"}
                </span>
            </div>
            <div className="hud-centre">
                <div className="gauge" title="Budget: what the run has spent against its maxCostUsd">
                    <span>BUDGET: $0.00 / {maxCost !== undefined ? `$${maxCost.toFixed(2)} MAX` : "UNBOUNDED"}</span>
                    <span className="gauge-bar"><span style={{ width: "0%" }} /></span>
                </div>
                <div className="gauge traffic" title={map.fogged ? "Fog of war: build a Telemetry Radar or an Audit Archive to see the run." : "Traffic over the last three seconds"}>
                    <span>
                        <b className="out">▲ {traffic ? traffic.outboundPerSecond.toFixed(1) : "0.0"}/s</b>
                        <b className="in">▼ {traffic ? traffic.inboundPerSecond.toFixed(1) : "0.0"}/s</b>
                        {traffic && traffic.denied > 0 && <b className="denied">✕ {traffic.denied}</b>}
                    </span>
                    <span className="live">{live ? "LIVE" : simulate ? (map.fogged ? "FOGGED" : "SIMULATED") : "PAUSED"}</span>
                </div>
                <div className="gauge turns">
                    <span>TURNS: 0 / {maxTurns ?? "default"}</span>
                    <span className="gauge-bar"><span style={{ width: "0%" }} /></span>
                </div>
            </div>
            <div className="hud-right">
                <button
                    type="button"
                    disabled={fleetSize === 0 || testing}
                    title={fleetSize === 0 ? "Watch an agent host in the Live Fleet to test it." : "Checks every watched agent is alive, then runs one real prompt on each."}
                    onClick={onPlay}>
                    {testing ? "Testing…" : "▶ Play / Test"}
                </button>
                <label className="toggle" title="Simulated turns, played the way the loop plays them, while no real run is drawn.">
                    <input type="checkbox" checked={simulate} onChange={event => onSimulate(event.target.checked)} /> Traffic
                </label>
                <button type="button" className="icon" aria-pressed={!muted} title={muted ? "Sound is off" : "Sound is on"} onClick={() => onMute(!muted)}>{muted ? "🔇" : "🔊"}</button>
                <select aria-label="Load a scenario" value="" onChange={event => event.target.value && onScenario(event.target.value)}>
                    <option value="">Scenarios…</option>
                    {scenarios.map(name => <option key={name} value={name}>{name}</option>)}
                </select>
                <button type="button" onClick={onOpen}>Open</button>
                <button type="button" className="primary" onClick={onExport}>Export agent.json</button>
                <button type="button" onClick={onReset}>Reset to Empty Seed</button>
            </div>
        </header>
    );
}

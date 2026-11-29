// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { AgentDocument } from "../../models/documents/agentDocument";
import type { StudioMap } from "../../models/studios/studioMap";

interface TopHudProps {
    document: AgentDocument;
    map: StudioMap;
    crumbs: string[];
    onCrumb: (depth: number) => void;
    onOpen: () => void;
    onExport: () => void;
    onReset: () => void;
}

function numberAt(value: unknown, key: string): number | undefined {
    if (typeof value === "object" && value !== null && key in value) {
        const found = (value as Record<string, unknown>)[key];

        return typeof found === "number" ? found : undefined;
    }

    return undefined;
}

export function TopHud({ document, map, crumbs, onCrumb, onOpen, onExport, onReset }: TopHudProps) {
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
                <div className="gauge turns">
                    <span>TURNS: 0 / {maxTurns ?? "default"}</span>
                    <span className="gauge-bar"><span style={{ width: "0%" }} /></span>
                </div>
            </div>
            <div className="hud-right">
                <button type="button" disabled title="Running a prompt needs the Studio host. It arrives in the next phase.">▶ Play / Test</button>
                <button type="button" onClick={onOpen}>Open</button>
                <button type="button" className="primary" onClick={onExport}>Export agent.json</button>
                <button type="button" onClick={onReset}>Reset to Empty Seed</button>
            </div>
        </header>
    );
}

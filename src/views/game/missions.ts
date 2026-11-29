// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { StudioMap } from "../../models/studios/studioMap";

// The campaign: one agent, grown the way the Standard grows one. Every objective is read from
// the document, so finishing one is building the agent, never a game rule of its own.
export interface Objective {
    id: string;
    title: string;
    hint: string;
    done: boolean;
}

export function describeMissions(map: StudioMap): Objective[] {
    const built = (...keys: string[]) => keys.some(key =>
        key === "brain" ? map.hq.present : map.buildings.some(building => building.capability.key === key && building.present));
    const reached = (profile: string) => map.readiness.profiles.some(each => each.profile === profile && each.reached);

    return [
        { id: "ignite", title: "Ignite the HQ", hint: "Drag the HQ from the command card to the centre of the map.", done: built("brain") },
        { id: "recall", title: "Give it something to recall", hint: "Build a Skills Depot, Knowledge Refinery or Memory Silo in the orange district.", done: built("skills", "knowledge", "memory") },
        { id: "guard", title: "Guard the gate", hint: "Build a Gate Turret or Rule Barrier so every prompt is screened.", done: built("gate", "ruleGate") },
        { id: "sight", title: "Lift the fog of war", hint: "Raise a Telemetry Radar or an Audit Archive to watch the run move.", done: built("telemetry", "audit") },
        { id: "reliable", title: "Reach the Reliable tier", hint: "Follow the stars on the command card.", done: reached("Reliable") },
        { id: "reach", title: "Reach beyond the walls", hint: "Build an MCP Outpost or a Sub-Agent Base, then fill it in its dossier.", done: built("mcp", "agents") },
        { id: "enterprise", title: "Reach the Enterprise tier", hint: "A perimeter, approvals, a ledger and a budget.", done: reached("Enterprise") }
    ];
}

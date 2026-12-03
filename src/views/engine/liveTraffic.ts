// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Nature } from "../../models/capabilities/nature";
import type { FleetMember } from "../../models/fleets/fleetMember";
import type { RunEvent } from "../../models/runs/runEvent";
import type { StudioMap } from "../../models/studios/studioMap";
import type { SignalKind, TrafficEvent } from "./traffic";

const denials = new Set(["GateRefused", "JudgeRejected", "ContractRejected", "ToolDenied", "BudgetExceeded", "RunFailed"]);

const natureOf: Record<string, Nature> = {
    Recalled: "Data",
    GateAccepted: "Decision", GateRefused: "Decision", Redacted: "Decision",
    JudgeAccepted: "Decision", JudgeRejected: "Decision", ContractRejected: "Decision",
    ToolsOffered: "Direction", ToolDenied: "Direction", ApprovalRequired: "Direction",
    ToolStarted: "Direction", ToolCompleted: "Direction", BudgetExceeded: "Direction"
};

// Real runs, as the map draws them: every packet is a frame the host streamed, never one made
// up. The primary member's run moves through the buildings of the agent being designed; a
// watched member's run is drawn at its own place in the fleet, because the Studio cannot see
// its buildings. A run thinks in many Thinking frames, drawn once per run as one trip to the
// model.
export class LiveTraffic {
    private readonly thinking = new Set<string>();

    public beginRun(member: FleetMember, map: StudioMap, prompt: string): TrafficEvent[] {
        this.thinking.delete(member.id);

        return member.primary
            ? [{ kind: "Prompt", from: "operator", to: this.entryOf(map), nature: "Identity", direction: "in", label: `Prompt: ${prompt}` }]
            : [{ kind: "Prompt", from: "operator", to: this.placeOf(member), nature: "Identity", direction: "in", label: `${member.name}: prompt sent` }];
    }

    public translate(member: FleetMember, event: RunEvent, map: StudioMap): TrafficEvent[] {
        if (event.type === "Thinking" && this.thinking.has(member.id)) {
            return [];
        }

        if (event.type === "Thinking") {
            this.thinking.add(member.id);
        }

        return member.primary
            ? this.translatePrimary(event, map)
            : this.translateWatched(member, event);
    }

    private translateWatched(member: FleetMember, event: RunEvent): TrafficEvent[] {
        const place = this.placeOf(member);

        if (event.type === "Response") {
            return [{ kind: "Response", from: place, to: "operator", nature: "Identity", direction: "out", label: `${member.name}: ${event.content}` }];
        }

        if (event.type === "Error") {
            return [this.eventOf("RunFailed", place, place, `${member.name}: run failed: ${event.content}`)];
        }

        const kind = event.signal?.kind ?? (event.type === "Thinking" ? "Thinking" : null);

        return kind
            ? [this.eventOf(kind, place, place, `${member.name}: ${kind}`)]
            : [];
    }

    private translatePrimary(event: RunEvent, map: StudioMap): TrafficEvent[] {
        const has = (key: string) => map.buildings.some(building => building.capability.key === key && building.present);
        const first = (...keys: string[]) => keys.find(has);
        const at = (key: string | undefined) => (key ? `building:${key}` : "hq");

        const model = map.sources.find(source => source.kind === "model" && source.ownerKey === "brain")
            ?? map.sources.find(source => source.kind === "model");

        if (event.type === "Thinking") {
            return [this.eventOf("Thinking", "hq", model ? `source:${model.id}` : "hq", "Thinking with the model")];
        }

        // A run that faulted ends with the host's Error frame (SPEC.md §4.14.3): drawn as a
        // refusal coming back from the model, carrying the reason the host gave.
        if (event.type === "Error") {
            return [this.eventOf("RunFailed", model ? `source:${model.id}` : "hq", "hq", `Run failed: ${event.content}`)];
        }

        if (event.type === "Response") {
            return [{ kind: "Response", from: "hq", to: "operator", nature: "Identity", direction: "out", label: event.content }];
        }

        const signal = event.signal;

        if (!signal) {
            return [];
        }

        const label = signal.subjects.length ? `${signal.kind}: ${signal.subjects.join(", ")}` : signal.kind;
        const entry = this.entryOf(map);

        switch (signal.kind) {
            case "GateAccepted": return [this.eventOf(signal.kind, entry, "hq", label)];
            case "GateRefused": return [this.eventOf(signal.kind, entry, entry, label)];
            case "Recalled": return signal.subjects.map(subject =>
                this.eventOf(signal.kind, at(first(subject === "session" ? "sessions" : subject)), "hq", label));
            case "Redacted": return [this.eventOf(signal.kind, "hq", at(first("redact")), label)];
            case "JudgeAccepted":
            case "JudgeRejected": return [this.eventOf(signal.kind, "hq", at(first("judge", "ruleJudge")), label)];
            case "ContractRejected": return [this.eventOf(signal.kind, "hq", at(first("contract")), label)];
            case "ToolsOffered": return [this.eventOf(signal.kind, "hq", at(first("allowTools", "permissions", "mcp")), label)];
            case "ToolDenied": return [this.eventOf(signal.kind, "hq", at(first("allowTools", "permissions")), label)];
            case "ApprovalRequired": return [this.eventOf(signal.kind, "hq", at(first("requireApproval")), label)];
            case "ToolStarted": return [this.eventOf(signal.kind, "hq", at(first("mcp")), label)];
            case "ToolCompleted": return [this.eventOf(signal.kind, at(first("mcp")), "hq", label)];
            case "BudgetExceeded": return [this.eventOf(signal.kind, "hq", at(first("budget")), label)];
            default: return [this.eventOf(signal.kind, "hq", "hq", label)];
        }
    }

    private eventOf(kind: string, from: string, to: string, label: string): TrafficEvent {
        return {
            kind: kind as SignalKind,
            from,
            to,
            nature: natureOf[kind] ?? "Identity",
            direction: to === "hq" || to === "operator" ? "in" : "out",
            label,
            ...(denials.has(kind) ? { denied: true } : {}),
            ...(kind === "ApprovalRequired" ? { held: true } : {})
        };
    }

    private entryOf(map: StudioMap): string {
        const gate = ["gate", "ruleGate"].find(key => map.buildings.some(building => building.capability.key === key && building.present));

        return gate ? `building:${gate}` : "hq";
    }

    private placeOf(member: FleetMember): string {
        return `source:fleet:${member.id}`;
    }
}

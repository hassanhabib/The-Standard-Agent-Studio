// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Nature } from "../../models/capabilities/nature";
import type { StudioMap } from "../../models/studios/studioMap";

// The run, as the map sees it: packets between places. Each one carries the Signal kind it
// stands for (spec §4.14.2), so the Studio host's real stream replaces the simulation one for
// one. A place is "hq", "operator", "building:<key>" or "source:<id>".
export type SignalKind =
    | "Prompt" | "Recalled" | "ToolsOffered" | "GateAccepted" | "GateRefused" | "Redacted"
    | "Thinking" | "JudgeAccepted" | "JudgeRejected" | "ContractRejected" | "ToolDenied"
    | "ApprovalRequired" | "ToolStarted" | "ToolCompleted" | "BudgetExceeded" | "Recorded" | "Handoff" | "Response" | "RunFailed";

export interface TrafficEvent {
    kind: SignalKind;
    from: string;
    to: string;
    nature: Nature;
    direction: "out" | "in";
    label: string;
    denied?: boolean;
    held?: boolean;
}

export interface TrafficStats {
    simulated: boolean;
    outboundPerSecond: number;
    inboundPerSecond: number;
    total: number;
    denied: number;
    recent: { time: number; kind: SignalKind; label: string; direction: "out" | "in"; denied?: boolean }[];
}

interface Scheduled {
    at: number;
    event: TrafficEvent;
}

const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

// Turns, played as the loop plays them: the prompt passes the gate, the Data buildings recall,
// the brain thinks with its model, the judge rules, Direction acts through its servers or is
// refused at the wall, and the trail is written. Allied agents run turns of their own, so a
// fleet of hundreds keeps the frontier busy.
export class TrafficSimulator {
    private queue: Scheduled[] = [];
    private clock = 0;
    private nextTurn = 0;
    private map: StudioMap | null = null;

    public update(map: StudioMap): void {
        this.map = map;
    }

    public tick(deltaMS: number): TrafficEvent[] {
        this.clock += deltaMS;
        const map = this.map;

        if (map && map.hq.present && this.clock >= this.nextTurn) {
            const allies = map.sources.filter(source => source.kind === "agent").length;
            const concurrency = Math.min(14, 1 + Math.ceil(allies / 12));
            this.scheduleTurn(map, this.clock);
            this.nextTurn = this.clock + 2600 / concurrency + Math.random() * 900;
        }

        const due = this.queue.filter(item => item.at <= this.clock);
        this.queue = this.queue.filter(item => item.at > this.clock);

        return due.map(item => item.event);
    }

    private scheduleTurn(map: StudioMap, start: number): void {
        const has = (key: string) => map.buildings.some(building => building.capability.key === key && building.present);
        const sources = (kind: string) => map.sources.filter(source => source.kind === kind);
        let t = start;
        const at = (delay: number, event: TrafficEvent) => {
            t += delay;
            this.queue.push({ at: t, event });
        };

        const allies = sources("agent");
        const ally = allies.length > 0 && Math.random() < Math.min(0.8, allies.length / 6) ? pick(allies) : null;

        // An ally's own turn: it thinks with a model and hands its result home.
        if (ally && Math.random() < 0.55) {
            const models = sources("model");

            if (models.length) {
                at(0, { kind: "Thinking", from: `source:${ally.id}`, to: `source:${pick(models).id}`, nature: "Decision", direction: "out", label: `${ally.label} thinks` });
            }

            at(600, { kind: "Handoff", from: `source:${ally.id}`, to: "hq", nature: "Direction", direction: "in", label: `${ally.label} hands off` });

            return;
        }

        const origin = ally ? `source:${ally.id}` : "operator";
        const entry = has("gate") ? "building:gate" : has("ruleGate") ? "building:ruleGate" : "hq";
        const refused = entry !== "hq" && Math.random() < 0.08;

        at(0, { kind: "Prompt", from: origin, to: entry, nature: "Identity", direction: "in", label: ally ? `${ally.label} asks` : "Prompt received" });

        if (refused) {
            at(500, { kind: "GateRefused", from: entry, to: entry, nature: "Decision", direction: "in", label: "Gate refused the request", denied: true });

            return;
        }

        if (entry !== "hq") {
            at(500, { kind: "GateAccepted", from: entry, to: "hq", nature: "Decision", direction: "in", label: "Gate accepted" });
        }

        if (has("redact")) {
            at(250, { kind: "Redacted", from: "hq", to: "building:redact", nature: "Decision", direction: "out", label: "PII redacted" });
        }

        for (const kind of ["skills", "knowledge", "memory", "sessions"]) {
            for (const source of sources(kind).slice(0, 3)) {
                at(140, { kind: "Recalled", from: `source:${source.id}`, to: `building:${kind}`, nature: "Data", direction: "in", label: `Recalled ${kind}: ${source.label}` });
                at(380, { kind: "Recalled", from: `building:${kind}`, to: "hq", nature: "Data", direction: "in", label: `${kind} into context` });
            }
        }

        const brainModel = map.sources.find(source => source.kind === "model" && source.ownerKey === "brain") ?? sources("model")[0];

        if (brainModel) {
            at(300, { kind: "Thinking", from: "hq", to: `source:${brainModel.id}`, nature: "Identity", direction: "out", label: `Request → ${brainModel.label}` });
            at(900, { kind: "Thinking", from: `source:${brainModel.id}`, to: "hq", nature: "Identity", direction: "in", label: `Response ← ${brainModel.label}` });
        }

        const servers = sources("mcp");
        const wall = has("allowTools") ? "building:allowTools" : has("permissions") ? "building:permissions" : null;

        if (servers.length || has("allowTools")) {
            if (wall && Math.random() < 0.12) {
                at(300, { kind: "ToolDenied", from: "hq", to: wall, nature: "Direction", direction: "out", label: "Tool denied at the perimeter", denied: true });
            } else if (has("requireApproval") && Math.random() < 0.15) {
                at(300, { kind: "ApprovalRequired", from: "hq", to: "building:requireApproval", nature: "Direction", direction: "out", label: "Act held for approval", held: true });
            } else if (servers.length) {
                const server = pick(servers);
                at(300, { kind: "ToolStarted", from: "hq", to: `source:${server.id}`, nature: "Direction", direction: "out", label: `Tool call → ${server.label}` });
                at(700, { kind: "ToolCompleted", from: `source:${server.id}`, to: "hq", nature: "Direction", direction: "in", label: `Tool result ← ${server.label}` });
            }
        }

        const judge = has("judge") ? "building:judge" : has("ruleJudge") ? "building:ruleJudge" : null;

        if (judge) {
            const rejected = Math.random() < 0.07;
            at(300, { kind: rejected ? "JudgeRejected" : "JudgeAccepted", from: "hq", to: judge, nature: "Decision", direction: "out", label: rejected ? "Judge rejected the answer" : "Judge accepted", denied: rejected });
        }

        for (const sink of sources("sink")) {
            at(120, { kind: "Recorded", from: "hq", to: `source:${sink.id}`, nature: "Decision", direction: "out", label: `Written to ${sink.label}` });
        }

        at(200, { kind: "Response", from: "hq", to: origin, nature: "Identity", direction: "out", label: ally ? `Answer → ${ally.label}` : "Answer sent" });
    }
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { ISchemaBroker } from "../../../brokers/schemas/schemaBroker";
import type { Capability, CapabilityPlacement } from "../../../models/capabilities/capability";
import { capabilityPlacements } from "../../../models/capabilities/capabilityPlacements";
import type { Nature } from "../../../models/capabilities/nature";
import type { JsonSchema } from "../../../models/schemas/jsonSchema";
import { tryCatch } from "./capabilityService.exceptions";

export interface ICapabilityService {
    retrieveAllCapabilities(): Capability[];
}

// What the words of a key and its description suggest about its nature. A key the framework
// adds before this studio places it still composes, so it is drawn rather than refused: on the
// outer ring, in the sector its own description points to, marked as inferred.
const natureWords: Record<Exclude<Nature, "Identity">, string[]> = {
    Data: ["knowledge", "memory", "skill", "session", "recall", "passage", "source", "index", "history", "document", "retriev"],
    Decision: ["gate", "judge", "guard", "brain", "model", "budget", "redact", "telemetry", "audit", "log", "contract", "review", "screen"],
    Direction: ["tool", "mcp", "agent", "approval", "effect", "act", "permission", "perimeter", "risk", "call", "run once", "compensat"]
};

export class CapabilityService implements ICapabilityService {
    constructor(
        private readonly schemaBroker: ISchemaBroker,
        private readonly placements: CapabilityPlacement[] = capabilityPlacements) { }

    public retrieveAllCapabilities(): Capability[] {
        return tryCatch(() => {
            const sections = this.schemaBroker.selectAgentDocumentSchema().properties ?? {};
            const placedKeys = new Set(this.placements.map(placement => placement.key));

            const placed = this.placements
                .filter(placement => placement.key in sections)
                .map(placement => withSection(placement, sections[placement.key]));

            const frontier = Object.keys(sections)
                .filter(key => !placedKeys.has(key))
                .map(key => withSection(inferPlacement(key, sections[key]), sections[key], true));

            return [...placed, ...frontier];
        });
    }
}

function withSection(placement: CapabilityPlacement, section: JsonSchema, inferred = false): Capability {
    return {
        ...placement,
        ...(inferred ? { inferred } : {}),
        description: section.description ?? "",
        schema: section,
        example: section.examples?.[0]
    };
}

function inferPlacement(key: string, section: JsonSchema): CapabilityPlacement {
    const words = `${key.replace(/([A-Z])/g, " $1")} ${section.description ?? ""}`.toLowerCase();
    const scored = (Object.keys(natureWords) as (keyof typeof natureWords)[])
        .map(nature => ({ nature, score: natureWords[nature].filter(word => words.includes(word)).length }));

    const best = scored.reduce((leader, next) => (next.score > leader.score ? next : leader));

    return {
        key,
        title: key.replace(/([A-Z])/g, " $1").replace(/^./, first => first.toUpperCase()),
        building: "Frontier Outpost",
        nature: best.score > 0 ? best.nature : "Decision",
        ring: 3
    };
}

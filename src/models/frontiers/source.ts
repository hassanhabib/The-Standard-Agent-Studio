// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Nature } from "../capabilities/nature";

// What a source is on the frontier: a place outside the base that a building reaches.
// Models are thought with, folders and servers are recalled from or acted on, sinks are
// written to, and allies are other agents of the fleet.
export type SourceKind = "model" | "skills" | "knowledge" | "memory" | "sessions" | "mcp" | "agent" | "sink";

export interface Source {
    id: string;
    kind: SourceKind;
    label: string;
    ownerKey: string;
    nature: Nature;
    agentIndex?: number;
    // For depots that come in numbers (skills, MCP servers): which entry of the list this is,
    // and whether it is reached over the network rather than on this machine.
    entryIndex?: number;
    remote?: boolean;
}

// A source at its place on the frontier, beyond the outer ring.
export interface PlacedSource extends Source {
    angle: number;
    radius: number;
    x: number;
    y: number;
}

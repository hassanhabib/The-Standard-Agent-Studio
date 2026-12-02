// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { create } from "zustand";
import type { AgentDocument, JsonValue } from "../../models/documents/agentDocument";
import type { FleetMember } from "../../models/fleets/fleetMember";

// The one source of truth for the views: the agent document, which agent of the fleet is
// open, and what the person is pointing at. Everything on screen is projected from it.
interface StudioState {
    root: AgentDocument;
    path: number[];
    selectedKey: string | null;
    placingKey: string | null;
    draggingKey: string | null;
    simulate: boolean;
    live: boolean;
    setLive: (live: boolean) => void;
    fleet: FleetMember[];
    setFleet: (fleet: FleetMember[]) => void;
    setDragging: (key: string | null) => void;
    setSimulate: (simulate: boolean) => void;
    setRoot: (root: AgentDocument) => void;
    setCapability: (key: string, value: JsonValue | undefined) => void;
    replaceCurrent: (document: AgentDocument) => void;
    openAgent: (index: number) => void;
    closeTo: (depth: number) => void;
    select: (key: string | null) => void;
    startPlacing: (key: string | null) => void;
    selectedSource: string | null;
    selectSource: (id: string | null) => void;
    appendEntry: (key: string, entry: JsonValue) => void;
    removeEntry: (key: string, index: number) => void;
    layout: Record<string, { x: number; y: number }>;
    moveTo: (place: string, point: { x: number; y: number }) => void;
    resetLayout: () => void;
}

// Where the player has moved things: a view of the map, never part of the agent. It is kept
// per agent of the fleet, so each base keeps its own arrangement.
const layoutKey = "studio.layout";
const fleetKey = "studio.fleet";

function readFleet(): FleetMember[] {
    try {
        return JSON.parse(localStorage.getItem(fleetKey) ?? "[]");
    } catch {
        return [];
    }
}

function writeFleet(fleet: FleetMember[]): void {
    try {
        localStorage.setItem(fleetKey, JSON.stringify(fleet));
    } catch {
        // A blocked storage only forgets the fleet on reload.
    }
}

function readLayout(): Record<string, { x: number; y: number }> {
    try {
        return JSON.parse(localStorage.getItem(layoutKey) ?? "{}");
    } catch {
        return {};
    }
}

function writeLayout(layout: Record<string, { x: number; y: number }>): void {
    try {
        localStorage.setItem(layoutKey, JSON.stringify(layout));
    } catch {
        // A blocked storage only forgets the arrangement on reload.
    }
}

export const placeKey = (path: number[], place: string) => `${path.join("/")}|${place}`;

const listOf = (value: JsonValue | undefined): JsonValue[] =>
    value === undefined || value === null || value === false ? [] : Array.isArray(value) ? value : [value];

export function documentAt(root: AgentDocument, path: number[]): AgentDocument {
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

export const useStudioStore = create<StudioState>(set => ({
    root: {},
    path: [],
    selectedKey: null,
    placingKey: null,
    draggingKey: null,
    simulate: true,
    live: false,
    setLive: live => set({ live }),
    fleet: readFleet(),
    setFleet: fleet => { writeFleet(fleet); set({ fleet }); },
    setDragging: draggingKey => set({ draggingKey }),
    setSimulate: simulate => set({ simulate }),
    setRoot: root => set({ root, path: [], selectedKey: null, placingKey: null }),
    setCapability: (key, value) => set(state => {
        const { [key]: _previous, ...rest } = documentAt(state.root, state.path);
        const next = value === undefined ? rest : { ...rest, [key]: value };

        return { root: replaceAt(state.root, state.path, next) };
    }),
    replaceCurrent: document => set(state => ({ root: replaceAt(state.root, state.path, document) })),
    openAgent: index => set(state => ({ path: [...state.path, index], selectedKey: null, placingKey: null })),
    closeTo: depth => set(state => ({ path: state.path.slice(0, depth), selectedKey: null, placingKey: null })),
    select: selectedKey => set({ selectedKey, placingKey: null, selectedSource: null }),
    startPlacing: placingKey => set({ placingKey, selectedKey: null, selectedSource: null }),
    selectedSource: null,
    selectSource: selectedSource => set({ selectedSource, selectedKey: null, placingKey: null }),
    appendEntry: (key, entry) => set(state => {
        const document = documentAt(state.root, state.path);
        const entries = [...listOf(document[key]), entry];

        return { root: replaceAt(state.root, state.path, { ...document, [key]: entries.length === 1 ? entries[0] : entries }) };
    }),
    removeEntry: (key, index) => set(state => {
        const document = documentAt(state.root, state.path);
        const entries = listOf(document[key]).filter((_, at) => at !== index);
        const { [key]: _previous, ...rest } = document;
        const next = entries.length === 0 ? rest : { ...rest, [key]: entries.length === 1 ? entries[0] : entries };

        return { root: replaceAt(state.root, state.path, next), selectedSource: null };
    }),
    layout: readLayout(),
    moveTo: (place, point) => set(state => {
        const layout = { ...state.layout, [placeKey(state.path, place)]: point };
        writeLayout(layout);

        return { layout };
    }),
    resetLayout: () => set(state => {
        const prefix = `${state.path.join("/")}|`;
        const layout = Object.fromEntries(Object.entries(state.layout).filter(([key]) => !key.startsWith(prefix)));
        writeLayout(layout);

        return { layout };
    })
}));

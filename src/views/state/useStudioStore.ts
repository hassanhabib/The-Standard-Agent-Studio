// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { create } from "zustand";
import type { AgentDocument, JsonValue } from "../../models/documents/agentDocument";

// The one source of truth for the views: the agent document, which agent of the fleet is
// open, and what the person is pointing at. Everything on screen is projected from it.
interface StudioState {
    root: AgentDocument;
    path: number[];
    selectedKey: string | null;
    placingKey: string | null;
    draggingKey: string | null;
    simulate: boolean;
    setDragging: (key: string | null) => void;
    setSimulate: (simulate: boolean) => void;
    setRoot: (root: AgentDocument) => void;
    setCapability: (key: string, value: JsonValue | undefined) => void;
    replaceCurrent: (document: AgentDocument) => void;
    openAgent: (index: number) => void;
    closeTo: (depth: number) => void;
    select: (key: string | null) => void;
    startPlacing: (key: string | null) => void;
}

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
    select: selectedKey => set({ selectedKey, placingKey: null }),
    startPlacing: placingKey => set({ placingKey, selectedKey: null })
}));

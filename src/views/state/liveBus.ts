// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { TrafficEvent } from "../engine/traffic";

// Real runs, told to the map as their frames arrive. The fleet panel speaks; the map listens.
type Listener = (events: TrafficEvent[]) => void;

const listeners = new Set<Listener>();

export function onLive(listener: Listener): () => void {
    listeners.add(listener);

    return () => listeners.delete(listener);
}

export function emitLive(events: TrafficEvent[]): void {
    listeners.forEach(listener => listener(events));
}

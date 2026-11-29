// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// A building carried from the command card to the map, told pointer move by pointer move. It is
// plain pointer events rather than the browser's drag and drop, which some browsers refuse to
// start from a button and others drop inside embedded pages.
export interface Carry {
    key: string;
    clientX: number;
    clientY: number;
    phase: "move" | "drop" | "cancel";
}

type Listener = (carry: Carry) => void;

const listeners = new Set<Listener>();

export function onCarry(listener: Listener): () => void {
    listeners.add(listener);

    return () => listeners.delete(listener);
}

export function carry(event: Carry): void {
    listeners.forEach(listener => listener(event));
}

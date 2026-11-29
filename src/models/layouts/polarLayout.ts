// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
export type Sector = "Data" | "Decision" | "Direction";

export type Ring = 0 | 1 | 2 | 3;

// Rings are maturity, from the seed at the centre outward; sectors are the Tri-Nature, 120
// degrees each, measured clockwise on screen from the positive x axis.
export const ringRadii: Record<Ring, number> = { 0: 0, 1: 160, 2: 290, 3: 420 };

export const sectorArcs: Record<Sector, { start: number; end: number }> = {
    Data: { start: 150, end: 270 },
    Decision: { start: 270, end: 390 },
    Direction: { start: 30, end: 150 }
};

export interface PolarSlot {
    key: string;
    ring: Ring;
    sector?: Sector;
    angle: number;
    x: number;
    y: number;
}

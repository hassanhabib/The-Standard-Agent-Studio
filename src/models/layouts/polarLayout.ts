// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
export type Sector = "Data" | "Decision" | "Direction";

export type Ring = 0 | 1 | 2 | 3;

// Rings are maturity, from the seed at the centre outward; sectors are the Tri-Nature, 120
// degrees each, measured clockwise on screen from the positive x axis.
export const ringRadii: Record<Ring, number> = { 0: 0, 1: 240, 2: 430, 3: 620 };

// The frontier lies beyond the outer ring: sources fill it in rows, each row further out, so
// a fleet of hundreds still has room. Models gather to the north, where the HQ looks, and the
// fleet's allied agents encircle everything, beyond every sector.
export const frontierBand = { start: 800, row: 130, spacing: 125, northArc: { start: 235, end: 305 }, fleetStart: 1120, fleetArc: { start: 0, end: 360 } };

// Inside the walls, beyond the outer ring: where what lives on this machine stands. The walls
// sit past the last home row, and the frontier and the fleet keep their distance beyond them.
export const homeBand = { start: 720, row: 100, spacing: 105, margin: 90, wall: 730 };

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

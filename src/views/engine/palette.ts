// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Nature } from "../../models/capabilities/nature";

// The Tri-Nature color standard: Data ore orange, Decision green, Direction blue; the HQ is all
// three. Red means only that something went wrong, and magenta that a person is being waited on.
export const natureColors: Record<Nature, { base: number; glow: number; css: string }> = {
    Data: { base: 0xff9100, glow: 0xffab40, css: "#FFAB40" },
    Decision: { base: 0x43a047, glow: 0x69f0ae, css: "#69F0AE" },
    Direction: { base: 0x1e88e5, glow: 0x40c4ff, css: "#40C4FF" },
    Identity: { base: 0xfff3e0, glow: 0xfff3e0, css: "#FFF3E0" }
};

export const steel = { top: 0x3a414c, left: 0x23282f, right: 0x2b3038, dormant: 0x161a20, frost: 0xdde6ee };
export const approval = 0xe040fb;
export const danger = 0xd50000;

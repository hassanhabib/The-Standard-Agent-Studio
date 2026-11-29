// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Nature } from "../../models/capabilities/nature";

// The Tri-Nature color standard: Data red, Decision green, Direction blue; the HQ is all three.
export const natureColors: Record<Nature, { base: number; glow: number; css: string }> = {
    Data: { base: 0xe53935, glow: 0xff5252, css: "#FF5252" },
    Decision: { base: 0x43a047, glow: 0x69f0ae, css: "#69F0AE" },
    Direction: { base: 0x1e88e5, glow: 0x40c4ff, css: "#40C4FF" },
    Identity: { base: 0xfff3e0, glow: 0xfff3e0, css: "#FFF3E0" }
};

export const steel = { top: 0x3a414c, left: 0x23282f, right: 0x2b3038, dormant: 0x161a20, frost: 0xdde6ee };
export const amber = 0xffb300;
export const danger = 0xd50000;

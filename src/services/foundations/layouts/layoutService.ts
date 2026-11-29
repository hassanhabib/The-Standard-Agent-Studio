// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { PolarSlot, Ring, Sector } from "../../../models/layouts/polarLayout";

export interface LayoutRequest {
    key: string;
    ring: Ring;
    sector?: Sector;
}

export interface ILayoutService {
    projectToIso(radius: number, angleDegrees: number): { x: number; y: number };
    retrieveSectorAt(angleDegrees: number): Sector;
    layOutSlots(requests: LayoutRequest[]): PolarSlot[];
}

// Geometry reaches no resource, so like ReturnService this foundation holds no broker.
export class LayoutService implements ILayoutService {
    public projectToIso(radius: number, angleDegrees: number): { x: number; y: number } {
        throw new Error("Not implemented");
    }

    public retrieveSectorAt(angleDegrees: number): Sector {
        throw new Error("Not implemented");
    }

    public layOutSlots(requests: LayoutRequest[]): PolarSlot[] {
        throw new Error("Not implemented");
    }
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { PlacedSource, Source } from "../../../models/frontiers/source";
import { frontierBand, ringRadii, sectorArcs, type PolarSlot, type Ring, type Sector } from "../../../models/layouts/polarLayout";

export interface LayoutRequest {
    key: string;
    ring: Ring;
    sector?: Sector;
}

export interface ILayoutService {
    projectToIso(radius: number, angleDegrees: number): { x: number; y: number };
    retrieveSectorAt(angleDegrees: number): Sector;
    layOutSlots(requests: LayoutRequest[]): PolarSlot[];
    layOutFrontier(sources: Source[]): PlacedSource[];
}

// Geometry reaches no resource, so like ReturnService this foundation holds no broker.
export class LayoutService implements ILayoutService {
    // A 2:1 squash of the flat circle gives the camera its RTS angle.
    public projectToIso(radius: number, angleDegrees: number): { x: number; y: number } {
        const radians = (angleDegrees * Math.PI) / 180;

        return { x: radius * Math.cos(radians), y: radius * Math.sin(radians) * 0.55 };
    }

    public retrieveSectorAt(angleDegrees: number): Sector {
        const angle = ((angleDegrees % 360) + 360) % 360;

        if (angle >= sectorArcs.Data.start && angle < sectorArcs.Data.end) {
            return "Data";
        }

        return angle >= sectorArcs.Direction.start && angle < sectorArcs.Direction.end
            ? "Direction"
            : "Decision";
    }

    // Every capability has one fixed slot: the n slots of a ring's sector divide its arc into
    // n + 1 equal steps, so the map and agent.json can always be read from each other.
    public layOutSlots(requests: LayoutRequest[]): PolarSlot[] {
        return requests.map(request => {
            if (!request.sector || request.ring === 0) {
                return { ...request, angle: 0, x: 0, y: 0 };
            }

            const neighbours = requests.filter(other => other.ring === request.ring && other.sector === request.sector);
            const arc = sectorArcs[request.sector];
            const step = (arc.end - arc.start) / (neighbours.length + 1);
            const angle = (arc.start + step * (neighbours.indexOf(request) + 1)) % 360;
            const { x, y } = this.projectToIso(ringRadii[request.ring], angle);

            return { ...request, angle, x, y };
        });
    }

    public layOutFrontier(sources: Source[]): PlacedSource[] {
        return sources.map(source => ({ ...source, angle: 0, radius: 0, x: 0, y: 0 }));
    }
}

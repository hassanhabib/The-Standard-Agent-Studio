// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { PlacedSource, Source } from "../../../models/frontiers/source";
import { frontierBand, homeBand, ringRadii, sectorArcs, type PolarSlot, type Ring, type Sector } from "../../../models/layouts/polarLayout";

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
    measureWall(sources: PlacedSource[]): number;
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

    // Each sector's sources fill rows outward: a row holds as many as fit its arc at the
    // spacing, and its sources divide the arc evenly, as the slots of a ring do.
    public layOutFrontier(sources: Source[]): PlacedSource[] {
        const placed = new Map<string, PlacedSource>();
        const isHome = (source: Source) => source.remote === false && source.kind !== "agent";
        const groupOf = (source: Source) => source.kind === "agent" ? "Fleet" : source.nature === "Identity" ? "North" : source.nature;
        const arcOf = (group: string) => group === "Fleet" ? frontierBand.fleetArc : group === "North" ? frontierBand.northArc : sectorArcs[group as Sector];

        const rowOut = (members: Source[], group: string, first: number, row: number, spacing: number, home: boolean) => {
            const arc = arcOf(group);
            const radians = ((arc.end - arc.start) * Math.PI) / 180;
            const full = arc.end - arc.start >= 360;
            let next = 0;

            for (let radius = first; next < members.length; radius += row) {
                const capacity = Math.max(1, Math.floor((radius * radians) / spacing));
                const slice = members.slice(next, next + capacity);
                const step = (arc.end - arc.start) / (full ? slice.length : slice.length + 1);

                slice.forEach((source, index) => {
                    const angle = (arc.start + step * (full ? index + 0.5 : index + 1)) % 360;
                    placed.set(source.id, { ...source, home, angle, radius, ...this.projectToIso(radius, angle) });
                });

                next += slice.length;
            }
        };

        const groups = (members: Source[]) => {
            const result = new Map<string, Source[]>();
            members.forEach(source => result.set(groupOf(source), [...(result.get(groupOf(source)) ?? []), source]));

            return result;
        };

        for (const [group, members] of groups(sources.filter(isHome))) {
            rowOut(members, group, homeBand.start, homeBand.row, homeBand.spacing, true);
        }

        const wall = this.measureWall([...placed.values()]);
        const frontier = frontierBand.start + (wall - homeBand.wall);
        const fleet = frontierBand.fleetStart + (wall - homeBand.wall);

        for (const [group, members] of groups(sources.filter(source => !isHome(source)))) {
            rowOut(members, group, group === "Fleet" ? fleet : frontier, frontierBand.row, frontierBand.spacing, false);
        }

        return sources.map(source => placed.get(source.id)!);
    }

    public measureWall(sources: PlacedSource[]): number {
        const home = sources.filter(source => source.home).map(source => source.radius);

        return Math.max(homeBand.wall, ...home.map(radius => radius + homeBand.margin));
    }
}

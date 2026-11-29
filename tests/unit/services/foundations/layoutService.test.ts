// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it } from "vitest";
import { LayoutService } from "../../../../src/services/foundations/layouts/layoutService";

const service = new LayoutService();

describe("LayoutService", () => {
    it.each([
        [0, 0, 0, 0],
        [100, 0, 100, 0],
        [100, 90, 0, 55],
        [100, 180, -100, 0],
        [100, 270, 0, -55]
    ])("ShouldProjectPolarToIsometric r=%d a=%d", (radius, angle, expectedX, expectedY) => {
        // when
        const actual = service.projectToIso(radius, angle);

        // then
        expect(actual.x).toBeCloseTo(expectedX, 6);
        expect(actual.y).toBeCloseTo(expectedY, 6);
    });

    it.each([
        [200, "Data"], [150, "Data"], [269.9, "Data"],
        [270, "Decision"], [0, "Decision"], [29.9, "Decision"], [-10, "Decision"], [720, "Decision"],
        [30, "Direction"], [90, "Direction"], [149.9, "Direction"]
    ] as const)("ShouldRetrieveTheSectorAt %d", (angle, expectedSector) => {
        // when
        const actualSector = service.retrieveSectorAt(angle);

        // then
        expect(actualSector).toBe(expectedSector);
    });

    it("ShouldLayOutSlotsEvenlyWithinTheirRingAndSector", () => {
        // given
        const requests = [
            { key: "brain", ring: 0 as const },
            { key: "skills", ring: 1 as const, sector: "Data" as const },
            { key: "knowledge", ring: 1 as const, sector: "Data" as const },
            { key: "memory", ring: 1 as const, sector: "Data" as const },
            { key: "gate", ring: 2 as const, sector: "Decision" as const }
        ];

        // when
        const actualSlots = service.layOutSlots(requests);

        // then
        expect(actualSlots.map(slot => [slot.key, slot.ring, slot.angle])).toEqual([
            ["brain", 0, 0],
            ["skills", 1, 180],
            ["knowledge", 1, 210],
            ["memory", 1, 240],
            ["gate", 2, 330]
        ]);

        const memory = actualSlots[3];
        expect(memory.x).toBeCloseTo(240 * Math.cos(240 * Math.PI / 180), 6);
        expect(memory.y).toBeCloseTo(240 * Math.sin(240 * Math.PI / 180) * 0.55, 6);
        expect(actualSlots[0]).toMatchObject({ x: 0, y: 0 });
    });
});

describe("LayoutService frontier", () => {
    const source = (id: string, nature: "Identity" | "Data" | "Decision" | "Direction") =>
        ({ id, kind: "skills" as const, label: id, ownerKey: "skills", nature });

    it("ShouldLayOutTheFrontierBeyondTheOuterRingInsideEachSourcesSector", () => {
        // given
        const sources = [source("a", "Data"), source("b", "Data"), source("m", "Identity"), source("d", "Direction")];

        // when
        const actual = service.layOutFrontier(sources);

        // then
        expect(actual.map(each => [each.id, each.radius, each.angle])).toEqual([
            ["a", 800, 190],
            ["b", 800, 230],
            ["m", 800, 270],
            ["d", 800, 90]
        ]);

        expect(actual[3].x).toBeCloseTo(0, 6);
        expect(actual[3].y).toBeCloseTo(800 * 0.55, 6);
    });

    it("ShouldOpenANewRowFurtherOutWhenASectorIsFull", () => {
        // given
        const many = Array.from({ length: 400 }, (_, index) => source(`agent-${index}`, "Direction"));

        // when
        const actual = service.layOutFrontier(many);

        // then
        const rows = new Set(actual.map(each => each.radius));
        expect(rows.size).toBeGreaterThan(1);
        expect(Math.min(...rows)).toBe(800);

        for (const each of actual) {
            expect(service.retrieveSectorAt(each.angle)).toBe("Direction");
        }

        const positions = new Set(actual.map(each => `${each.radius}:${each.angle.toFixed(3)}`));
        expect(positions.size).toBe(400);
    });

    it("ShouldEncircleTheBaseWithTheFleetBeyondEverySector", () => {
        // given
        const allies = Array.from({ length: 24 }, (_, index) =>
            ({ id: `agent:${index}`, kind: "agent" as const, label: `${index}`, ownerKey: "agents", nature: "Direction" as const }));

        // when
        const actual = service.layOutFrontier([source("a", "Data"), ...allies]);

        // then
        const fleet = actual.filter(each => each.kind === "agent");
        expect(Math.min(...fleet.map(each => each.radius))).toBeGreaterThan(actual[0].radius);
        expect(new Set(fleet.map(each => service.retrieveSectorAt(each.angle)))).toEqual(new Set(["Data", "Decision", "Direction"]));
    });

    it("ShouldKeepLocalSourcesInsideTheWallsAndRemoteOnesBeyond", () => {
        // given
        const local = { ...source("folder", "Data"), remote: false };
        const remote = { ...source("url", "Data"), remote: true };

        // when
        const actual = service.layOutFrontier([local, remote]);
        const wall = service.measureWall(actual);

        // then
        expect(actual.map(each => [each.id, each.home])).toEqual([["folder", true], ["url", false]]);
        expect(actual[0].radius).toBeGreaterThan(620);
        expect(actual[0].radius).toBeLessThan(wall);
        expect(actual[1].radius).toBeGreaterThan(wall);
        expect(service.retrieveSectorAt(actual[0].angle)).toBe("Data");
    });

    it("ShouldPushTheWallsOutAsLocalSourcesGrow", () => {
        // given
        const locals = Array.from({ length: 60 }, (_, index) => ({ ...source(`local-${index}`, "Data"), remote: false }));
        const remote = { ...source("url", "Data"), remote: true };
        const ally = { id: "agent:0", kind: "agent" as const, label: "ally", ownerKey: "agents", nature: "Direction" as const };

        // when
        const actual = service.layOutFrontier([...locals, remote, ally]);
        const wall = service.measureWall(actual);

        // then
        const home = actual.filter(each => each.home);
        expect(new Set(home.map(each => each.radius)).size).toBeGreaterThan(1);
        expect(Math.max(...home.map(each => each.radius))).toBeLessThan(wall);
        expect(actual.find(each => each.id === "url")!.radius).toBeGreaterThan(wall);
        expect(actual.find(each => each.id === "agent:0")!.radius).toBeGreaterThan(actual.find(each => each.id === "url")!.radius);
        expect(new Set(home.map(each => `${each.radius}:${each.angle.toFixed(3)}`)).size).toBe(60);
    });

    it("ShouldMeasureTheWallsAtTheOuterRingWhenNothingIsLocal", () => {
        // given
        const actual = service.layOutFrontier([source("url", "Data")]);

        // when
        const wall = service.measureWall(actual);

        // then
        expect(wall).toBe(730);
        expect(actual[0].radius).toBe(800);
    });
});

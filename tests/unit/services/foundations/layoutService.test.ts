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
        expect(memory.x).toBeCloseTo(160 * Math.cos(240 * Math.PI / 180), 6);
        expect(memory.y).toBeCloseTo(160 * Math.sin(240 * Math.PI / 180) * 0.55, 6);
        expect(actualSlots[0]).toMatchObject({ x: 0, y: 0 });
    });
});

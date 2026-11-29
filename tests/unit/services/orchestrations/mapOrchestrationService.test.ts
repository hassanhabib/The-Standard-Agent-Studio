// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it, vi } from "vitest";
import type { Capability } from "../../../../src/models/capabilities/capability";
import type { ICapabilityService } from "../../../../src/services/foundations/capabilities/capabilityService";
import { LayoutService } from "../../../../src/services/foundations/layouts/layoutService";
import { MapOrchestrationService } from "../../../../src/services/orchestrations/maps/mapOrchestrationService";

const capability = (key: string, nature: Capability["nature"], ring: Capability["ring"], companionOf?: string): Capability => ({
    key, title: key, building: key, nature, ring, ...(companionOf ? { companionOf } : {}),
    description: key, schema: { anyOf: [{ type: "string" }] }, example: key
});

describe("MapOrchestrationService", () => {
    it("ShouldRetrieveEveryBuildingAtItsSlotWithItsCompanions", () => {
        // given
        const capabilities = [
            capability("name", "Identity", 0, "brain"),
            capability("brain", "Identity", 0),
            capability("skills", "Data", 1),
            capability("knowledge", "Data", 1),
            capability("citeKnowledge", "Data", 1, "knowledge"),
            capability("gate", "Decision", 2)
        ];

        const capabilityService: ICapabilityService = { retrieveAllCapabilities: vi.fn(() => capabilities) };
        const layoutService = new LayoutService();
        const service = new MapOrchestrationService(capabilityService, layoutService);
        const document = { name: "teller", brain: { apiUrl: "u", model: "m" }, knowledge: "Knowledge" };

        const slots = layoutService.layOutSlots([
            { key: "brain", ring: 0 },
            { key: "skills", ring: 1, sector: "Data" },
            { key: "knowledge", ring: 1, sector: "Data" },
            { key: "gate", ring: 2, sector: "Decision" }
        ]);

        const state = (each: Capability) => ({
            capability: each,
            present: each.key in document,
            ...(each.key in document ? { value: document[each.key as keyof typeof document] } : {}),
            issues: []
        });

        // when
        const actualBuildings = service.retrieveAllBuildings(document);

        // then
        expect(actualBuildings).toEqual([
            { ...state(capabilities[1]), slot: slots[0], companions: [state(capabilities[0])] },
            { ...state(capabilities[2]), slot: slots[1], companions: [] },
            { ...state(capabilities[3]), slot: slots[2], companions: [state(capabilities[4])] },
            { ...state(capabilities[5]), slot: slots[3], companions: [] }
        ]);
    });
});

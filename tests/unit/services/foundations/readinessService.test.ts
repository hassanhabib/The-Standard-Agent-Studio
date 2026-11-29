// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it, vi } from "vitest";
import type { IProfileBroker } from "../../../../src/brokers/profiles/profileBroker";
import type { ProfileRequirement } from "../../../../src/models/readiness/profileRequirement";
import type { Readiness } from "../../../../src/models/readiness/readiness";
import { ReadinessService } from "../../../../src/services/foundations/readiness/readinessService";

const requirements: ProfileRequirement[] = [
    { profile: "Core", label: "A brain", anyOf: ["brain", "nativeBrain"] },
    { profile: "Reliable", label: "A gate", anyOf: ["gate", "ruleGate"] },
    { profile: "Enterprise", label: "A budget", anyOf: ["budget"] },
    { profile: "Critical", label: "Sessions", anyOf: ["sessions"] }
];

const createProfileBroker = (): IProfileBroker => ({
    selectAllProfileRequirements: vi.fn(() => requirements)
});

describe("ReadinessService", () => {
    it("ShouldReachEveryProfileWhoseRequirementsAndThoseBeneathItAreMet", () => {
        // given
        const profileBroker = createProfileBroker();
        const service = new ReadinessService(profileBroker);

        // A budget without a gate meets Enterprise's own requirement, but not Reliable's
        // beneath it: profiles build on each other.
        const document = { nativeBrain: { apiUrl: "u", model: "m" }, budget: { maxTokens: 1 }, memory: false };

        const expectedReadiness: Readiness = {
            highest: "Core",
            profiles: [
                { profile: "Core", reached: true, missing: [] },
                { profile: "Reliable", reached: false, missing: [{ label: "A gate", anyOf: ["gate", "ruleGate"] }] },
                { profile: "Enterprise", reached: false, missing: [] },
                { profile: "Critical", reached: false, missing: [{ label: "Sessions", anyOf: ["sessions"] }] }
            ]
        };

        // when
        const actualReadiness = service.retrieveReadiness(document);

        // then
        expect(actualReadiness).toEqual(expectedReadiness);
        expect(profileBroker.selectAllProfileRequirements).toHaveBeenCalledTimes(1);
    });

    it("ShouldNotCountAKeyTurnedOff", () => {
        // given
        const service = new ReadinessService(createProfileBroker());
        const document = { brain: { apiUrl: "u", model: "m" }, ruleGate: [], budget: { maxTokens: 1 }, sessions: "" };

        // when
        const actualReadiness = service.retrieveReadiness(document);

        // then
        expect(actualReadiness.highest).toBe("Core");
        expect(actualReadiness.profiles[1].missing).toEqual([{ label: "A gate", anyOf: ["gate", "ruleGate"] }]);
        expect(actualReadiness.profiles[3].missing).toEqual([{ label: "Sessions", anyOf: ["sessions"] }]);
    });
});

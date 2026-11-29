// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it, vi } from "vitest";
import type { Capability } from "../../../../src/models/capabilities/capability";
import type { PlacedSource } from "../../../../src/models/frontiers/source";
import type { DocumentIssue } from "../../../../src/models/documents/documentIssue";
import type { Assessment, Building } from "../../../../src/models/studios/studioMap";
import type { IAssessmentOrchestrationService } from "../../../../src/services/orchestrations/assessments/assessmentOrchestrationService";
import type { IMapOrchestrationService } from "../../../../src/services/orchestrations/maps/mapOrchestrationService";
import { StudioCoordinationService } from "../../../../src/services/coordinations/studios/studioCoordinationService";

const building = (key: string, present: boolean, companions: string[] = []): Building => ({
    capability: { key } as Capability,
    present,
    issues: [],
    slot: { key, ring: 1, angle: 0, x: 0, y: 0 },
    companions: companions.map(companion => ({ capability: { key: companion } as Capability, present: true, issues: [] }))
});

const frontier: PlacedSource[] = [{ id: "mcp:a", kind: "mcp", label: "a", ownerKey: "mcp", nature: "Direction", home: false, angle: 90, radius: 800, x: 0, y: 440 }];

const create = (buildings: Building[], issues: DocumentIssue[] = []) => {
    const assessment: Assessment = { issues, readiness: { profiles: [] } };
    const map: IMapOrchestrationService = { retrieveAllBuildings: vi.fn(() => buildings), retrieveFrontier: vi.fn(() => frontier) };
    const assessments: IAssessmentOrchestrationService = { assessDocument: vi.fn(() => assessment) };

    return { service: new StudioCoordinationService(map, assessments), assessment };
};

describe("StudioCoordinationService", () => {
    it("ShouldDescribeTheMapWithEachIssueOnTheBuildingThatOwnsIt", () => {
        // given
        const issues: DocumentIssue[] = [
            { key: "brain", path: "/brain", message: "needs \"model\"." },
            { key: "citeKnowledge", path: "/citeKnowledge", message: "must be a boolean or a string." },
            { key: "buget", path: "/buget", message: "\"buget\" is not a key of the agent document, so it refuses to compose." }
        ];

        const { service, assessment } = create(
            [building("brain", true), building("knowledge", true, ["citeKnowledge"]), building("telemetry", true)],
            issues);

        // when
        const actualMap = service.describeMap({});

        // then
        expect(actualMap.hq.capability.key).toBe("brain");
        expect(actualMap.hq.issues).toEqual([issues[0]]);
        expect(actualMap.buildings.map(each => each.capability.key)).toEqual(["knowledge", "telemetry"]);
        expect(actualMap.buildings[0].companions[0].issues).toEqual([issues[1]]);
        expect(actualMap.issues).toEqual(issues);
        expect(actualMap.readiness).toBe(assessment.readiness);
        expect(actualMap.fogged).toBe(false);
        expect(actualMap.sources).toBe(frontier);
    });

    it.each([
        [[], true],
        [["audit"], false],
        [["telemetry"], false]
    ])("ShouldKeepTheFogUntilTheRunCanBeSeen %j", (built, expectedFog) => {
        // given
        const { service } = create([
            building("brain", true),
            building("audit", built.includes("audit")),
            building("telemetry", built.includes("telemetry"))
        ]);

        // when
        const actualMap = service.describeMap({});

        // then
        expect(actualMap.fogged).toBe(expectedFog);
    });
});

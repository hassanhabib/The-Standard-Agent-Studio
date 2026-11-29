// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it, vi } from "vitest";
import type { Capability } from "../../../../src/models/capabilities/capability";
import type { DocumentIssue } from "../../../../src/models/documents/documentIssue";
import type { Readiness } from "../../../../src/models/readiness/readiness";
import type { ICapabilityService } from "../../../../src/services/foundations/capabilities/capabilityService";
import type { IDocumentValidationService } from "../../../../src/services/foundations/documentValidations/documentValidationService";
import type { IReadinessService } from "../../../../src/services/foundations/readiness/readinessService";
import { AnatomyOrchestrationService } from "../../../../src/services/orchestrations/anatomies/anatomyOrchestrationService";

const capability = (key: string, nature: Capability["nature"], region: Capability["region"], companionOf?: string): Capability => ({
    key, title: key, nature, region, companionOf, description: key, schema: { anyOf: [{ type: "string" }] }, example: key
});

const capabilities: Capability[] = [
    capability("name", "Identity", "Identity"),
    capability("knowledge", "Data", "Retrieval"),
    capability("citeKnowledge", "Data", "Retrieval", "knowledge"),
    capability("memory", "Data", "Recollection"),
    capability("brain", "Decision", "Inference"),
    capability("gate", "Decision", "Guardian"),
    capability("mcp", "Direction", "Execution"),
    capability("maxTurns", "Loop", "Bounds"),
    capability("audit", "Boundary", "Edges")
];

describe("AnatomyOrchestrationService", () => {
    it("ShouldDescribeTheAnatomyOfADocument", () => {
        // given
        const document = { name: "teller", knowledge: "Knowledge", citeKnowledge: true, brain: 5 };
        const issues: DocumentIssue[] = [{ key: "brain", path: "/brain", message: "must be an object." }];
        const readiness: Readiness = { profiles: [] };

        const capabilityService: ICapabilityService = { retrieveAllCapabilities: vi.fn(() => capabilities) };
        const documentValidationService: IDocumentValidationService = { validateDocument: vi.fn(() => issues) };
        const readinessService: IReadinessService = { retrieveReadiness: vi.fn(() => readiness) };

        const service = new AnatomyOrchestrationService(
            capabilityService, documentValidationService, readinessService);

        const slot = (key: string, value?: unknown, slotIssues: DocumentIssue[] = [], companions: unknown[] = []) => ({
            capability: capabilities.find(candidate => candidate.key === key),
            present: value !== undefined,
            ...(value !== undefined ? { value } : {}),
            issues: slotIssues,
            companions
        });

        const expectedSchema = {
            $schema: "https://json-schema.org/draft/2020-12/schema",
            type: "object",
            additionalProperties: false,
            properties: Object.fromEntries(capabilities.map(each => [each.key, each.schema]))
        };

        // when
        const actualAnatomy = service.describeAnatomy(document);

        // then
        expect(actualAnatomy).toEqual({
            identity: [slot("name", "teller")],
            natures: [
                {
                    nature: "Data", step: "Recall", regions: [
                        { region: "Retrieval", slots: [slot("knowledge", "Knowledge", [], [slot("citeKnowledge", true)])] },
                        { region: "Recollection", slots: [slot("memory")] }
                    ]
                },
                {
                    nature: "Decision", step: "Think", regions: [
                        { region: "Inference", slots: [slot("brain", 5, issues)] },
                        { region: "Guardian", slots: [slot("gate")] }
                    ]
                },
                {
                    nature: "Direction", step: "Act", regions: [
                        { region: "Perimeter", slots: [] },
                        { region: "Execution", slots: [slot("mcp")] }
                    ]
                }
            ],
            loop: [slot("maxTurns")],
            boundary: [slot("audit")],
            issues,
            readiness
        });

        expect(documentValidationService.validateDocument).toHaveBeenCalledWith(expectedSchema, document);
        expect(readinessService.retrieveReadiness).toHaveBeenCalledWith(document);
    });
});

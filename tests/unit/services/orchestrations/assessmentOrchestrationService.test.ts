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
import { AssessmentOrchestrationService } from "../../../../src/services/orchestrations/assessments/assessmentOrchestrationService";

describe("AssessmentOrchestrationService", () => {
    it("ShouldAssessTheDocumentAgainstTheSchemaItsCapabilitiesCarry", () => {
        // given
        const capabilities = [
            { key: "brain", schema: { anyOf: [{ type: "object" }] } },
            { key: "skills", schema: { anyOf: [{ type: "string" }] } }
        ] as Capability[];

        const issues: DocumentIssue[] = [{ key: "skills", path: "/skills", message: "must be a string." }];
        const readiness: Readiness = { profiles: [] };
        const document = { skills: 7 };

        const capabilityService: ICapabilityService = { retrieveAllCapabilities: vi.fn(() => capabilities) };
        const documentValidationService: IDocumentValidationService = { validateDocument: vi.fn(() => issues) };
        const readinessService: IReadinessService = { retrieveReadiness: vi.fn(() => readiness) };

        const service = new AssessmentOrchestrationService(capabilityService, documentValidationService, readinessService);

        // when
        const actualAssessment = service.assessDocument(document);

        // then
        expect(actualAssessment).toEqual({ issues, readiness });

        expect(documentValidationService.validateDocument).toHaveBeenCalledWith({
            $schema: "https://json-schema.org/draft/2020-12/schema",
            type: "object",
            additionalProperties: false,
            properties: { brain: capabilities[0].schema, skills: capabilities[1].schema }
        }, document);

        expect(readinessService.retrieveReadiness).toHaveBeenCalledWith(document);
    });
});

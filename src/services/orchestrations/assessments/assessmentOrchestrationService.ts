// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { AgentDocument } from "../../../models/documents/agentDocument";
import type { Assessment } from "../../../models/studios/studioMap";
import type { ICapabilityService } from "../../foundations/capabilities/capabilityService";
import type { IDocumentValidationService } from "../../foundations/documentValidations/documentValidationService";
import type { IReadinessService } from "../../foundations/readiness/readinessService";

export interface IAssessmentOrchestrationService {
    assessDocument(document: AgentDocument): Assessment;
}

export class AssessmentOrchestrationService implements IAssessmentOrchestrationService {
    constructor(
        private readonly capabilityService: ICapabilityService,
        private readonly documentValidationService: IDocumentValidationService,
        private readonly readinessService: IReadinessService) { }

    public assessDocument(document: AgentDocument): Assessment {
        const capabilities = this.capabilityService.retrieveAllCapabilities();

        // The document schema, rebuilt from the capabilities that carry its sections, so a
        // frontier key is validated by its own section like every other.
        const schema = {
            $schema: "https://json-schema.org/draft/2020-12/schema",
            type: "object",
            additionalProperties: false,
            properties: Object.fromEntries(capabilities.map(capability => [capability.key, capability.schema]))
        };

        return {
            issues: this.documentValidationService.validateDocument(schema, document),
            readiness: this.readinessService.retrieveReadiness(document)
        };
    }
}

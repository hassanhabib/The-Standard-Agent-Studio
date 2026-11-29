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
        throw new Error("Not implemented");
    }
}

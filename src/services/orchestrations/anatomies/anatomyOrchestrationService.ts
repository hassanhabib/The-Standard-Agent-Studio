// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Anatomy } from "../../../models/anatomies/anatomy";
import type { AgentDocument } from "../../../models/documents/agentDocument";
import type { ICapabilityService } from "../../foundations/capabilities/capabilityService";
import type { IDocumentValidationService } from "../../foundations/documentValidations/documentValidationService";
import type { IReadinessService } from "../../foundations/readiness/readinessService";

export interface IAnatomyOrchestrationService {
    describeAnatomy(document: AgentDocument): Anatomy;
}

export class AnatomyOrchestrationService implements IAnatomyOrchestrationService {
    constructor(
        private readonly capabilityService: ICapabilityService,
        private readonly documentValidationService: IDocumentValidationService,
        private readonly readinessService: IReadinessService) { }

    public describeAnatomy(document: AgentDocument): Anatomy {
        throw new Error("Not implemented");
    }
}

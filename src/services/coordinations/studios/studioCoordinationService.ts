// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { AgentDocument } from "../../../models/documents/agentDocument";
import type { StudioMap } from "../../../models/studios/studioMap";
import type { IAssessmentOrchestrationService } from "../../orchestrations/assessments/assessmentOrchestrationService";
import type { IMapOrchestrationService } from "../../orchestrations/maps/mapOrchestrationService";

export interface IStudioCoordinationService {
    describeMap(document: AgentDocument): StudioMap;
}

export class StudioCoordinationService implements IStudioCoordinationService {
    constructor(
        private readonly mapOrchestrationService: IMapOrchestrationService,
        private readonly assessmentOrchestrationService: IAssessmentOrchestrationService) { }

    public describeMap(document: AgentDocument): StudioMap {
        throw new Error("Not implemented");
    }
}

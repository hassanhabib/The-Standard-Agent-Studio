// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { FleetMember } from "../../../models/fleets/fleetMember";
import type { AgentDocument } from "../../../models/documents/agentDocument";
import type { Building, CapabilityState, StudioMap } from "../../../models/studios/studioMap";
import type { IAssessmentOrchestrationService } from "../../orchestrations/assessments/assessmentOrchestrationService";
import type { IMapOrchestrationService } from "../../orchestrations/maps/mapOrchestrationService";

export interface IStudioCoordinationService {
    describeMap(document: AgentDocument, fleet?: FleetMember[]): StudioMap;
}

export class StudioCoordinationService implements IStudioCoordinationService {
    constructor(
        private readonly mapOrchestrationService: IMapOrchestrationService,
        private readonly assessmentOrchestrationService: IAssessmentOrchestrationService) { }

    public describeMap(document: AgentDocument, fleet: FleetMember[] = []): StudioMap {
        const assessment = this.assessmentOrchestrationService.assessDocument(document);
        const withIssues = <T extends CapabilityState>(state: T): T => ({
            ...state,
            issues: assessment.issues.filter(issue => issue.key === state.capability.key)
        });

        const buildings: Building[] = this.mapOrchestrationService
            .retrieveAllBuildings(document)
            .map(building => ({ ...withIssues(building), companions: building.companions.map(withIssues) }));

        const hq = buildings.find(building => building.capability.key === "brain")!;
        const seen = buildings.some(building =>
            (building.capability.key === "telemetry" || building.capability.key === "audit") && building.present);

        return {
            hq,
            buildings: buildings.filter(building => building !== hq),
            issues: assessment.issues,
            readiness: assessment.readiness,
            fogged: !seen,
            sources: this.mapOrchestrationService.retrieveFrontier(document, fleet)
        };
    }
}

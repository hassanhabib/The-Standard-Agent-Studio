// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { AgentDocument } from "../../../models/documents/agentDocument";
import type { Building } from "../../../models/studios/studioMap";
import type { ICapabilityService } from "../../foundations/capabilities/capabilityService";
import type { ILayoutService } from "../../foundations/layouts/layoutService";

export interface IMapOrchestrationService {
    retrieveAllBuildings(document: AgentDocument): Building[];
}

export class MapOrchestrationService implements IMapOrchestrationService {
    constructor(
        private readonly capabilityService: ICapabilityService,
        private readonly layoutService: ILayoutService) { }

    public retrieveAllBuildings(document: AgentDocument): Building[] {
        throw new Error("Not implemented");
    }
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { AgentDocument } from "../../../models/documents/agentDocument";
import type { Capability } from "../../../models/capabilities/capability";
import type { Building, CapabilityState } from "../../../models/studios/studioMap";
import type { ICapabilityService } from "../../foundations/capabilities/capabilityService";
import type { FleetMember } from "../../../models/fleets/fleetMember";
import type { PlacedSource, Source } from "../../../models/frontiers/source";
import type { ISourceService } from "../../foundations/sources/sourceService";
import type { ILayoutService } from "../../foundations/layouts/layoutService";

export interface IMapOrchestrationService {
    retrieveAllBuildings(document: AgentDocument): Building[];
    retrieveFrontier(document: AgentDocument, fleet?: FleetMember[]): PlacedSource[];
}

export class MapOrchestrationService implements IMapOrchestrationService {
    constructor(
        private readonly capabilityService: ICapabilityService,
        private readonly layoutService: ILayoutService,
        private readonly sourceService: ISourceService) { }

    // The agents the Studio watches run beside the one it designs: every member but the primary
    // stands with the fleet, so their real runs have a place on the same map.
    public retrieveFrontier(document: AgentDocument, fleet: FleetMember[] = []): PlacedSource[] {
        const watched: Source[] = fleet
            .filter(member => !member.primary)
            .map(member => ({ id: `fleet:${member.id}`, kind: "agent", label: member.name, ownerKey: "fleet", nature: "Direction", remote: member.remote }));

        return this.layoutService.layOutFrontier([...this.sourceService.retrieveAllSources(document), ...watched]);
    }

    public retrieveAllBuildings(document: AgentDocument): Building[] {
        const capabilities = this.capabilityService.retrieveAllCapabilities();
        const standing = capabilities.filter(capability => !capability.companionOf);

        const slots = this.layoutService.layOutSlots(standing.map(capability => (
            capability.nature === "Identity"
                ? { key: capability.key, ring: 0 as const }
                : { key: capability.key, ring: capability.ring, sector: capability.nature })));

        const stateOf = (capability: Capability): CapabilityState => {
            const value = document[capability.key];

            return {
                capability,
                present: value !== undefined,
                ...(value !== undefined ? { value } : {}),
                issues: []
            };
        };

        return standing.map((capability, index) => ({
            ...stateOf(capability),
            slot: slots[index],
            companions: capabilities
                .filter(companion => companion.companionOf === capability.key)
                .map(stateOf)
        }));
    }
}

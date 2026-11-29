// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Anatomy, CapabilitySlot } from "../../../models/anatomies/anatomy";
import type { Capability } from "../../../models/capabilities/capability";
import { anatomyLayout } from "../../../models/capabilities/capabilityPlacements";
import type { Nature, Region } from "../../../models/capabilities/nature";
import type { JsonSchema } from "../../../models/schemas/jsonSchema";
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
        const capabilities = this.capabilityService.retrieveAllCapabilities();
        const issues = this.documentValidationService.validateDocument(toSchema(capabilities), document);
        const readiness = this.readinessService.retrieveReadiness(document);

        const slotOf = (capability: Capability): CapabilitySlot => {
            const value = document[capability.key];

            return {
                capability,
                present: value !== undefined,
                ...(value !== undefined ? { value } : {}),
                issues: issues.filter(issue => issue.key === capability.key),
                companions: capabilities
                    .filter(companion => companion.companionOf === capability.key)
                    .map(slotOf)
            };
        };

        const slotsIn = (nature: Nature, region?: Region): CapabilitySlot[] =>
            capabilities
                .filter(each => !each.companionOf)
                .filter(each => each.nature === nature && (region === undefined || each.region === region))
                .map(slotOf);

        return {
            identity: slotsIn("Identity"),
            natures: anatomyLayout.map(({ nature, step, regions }) => ({
                nature,
                step,
                regions: regions.map(region => ({ region, slots: slotsIn(nature, region) }))
            })),
            loop: slotsIn("Loop"),
            boundary: slotsIn("Boundary"),
            issues,
            readiness
        };
    }
}

// The document schema, rebuilt from the capabilities that carry its sections.
function toSchema(capabilities: Capability[]): JsonSchema {
    return {
        $schema: "https://json-schema.org/draft/2020-12/schema",
        type: "object",
        additionalProperties: false,
        properties: Object.fromEntries(capabilities.map(capability => [capability.key, capability.schema]))
    };
}

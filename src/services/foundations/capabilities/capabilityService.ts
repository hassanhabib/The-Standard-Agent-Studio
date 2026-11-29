// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { ISchemaBroker } from "../../../brokers/schemas/schemaBroker";
import type { Capability, CapabilityPlacement } from "../../../models/capabilities/capability";
import { capabilityPlacements } from "../../../models/capabilities/capabilityPlacements";
import { tryCatch } from "./capabilityService.exceptions";
import { validatePlacementsAgainstSchema } from "./capabilityService.validations";

export interface ICapabilityService {
    retrieveAllCapabilities(): Capability[];
}

export class CapabilityService implements ICapabilityService {
    constructor(
        private readonly schemaBroker: ISchemaBroker,
        private readonly placements: CapabilityPlacement[] = capabilityPlacements) { }

    public retrieveAllCapabilities(): Capability[] {
        return tryCatch(() => {
            const sections = this.schemaBroker.selectAgentDocumentSchema().properties ?? {};
            validatePlacementsAgainstSchema(this.placements, sections);

            return this.placements.map(placement => {
                const section = sections[placement.key];

                return {
                    ...placement,
                    description: section.description ?? "",
                    schema: section,
                    example: section.examples?.[0]
                };
            });
        });
    }
}

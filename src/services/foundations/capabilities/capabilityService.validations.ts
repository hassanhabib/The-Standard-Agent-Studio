// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { CapabilityPlacement } from "../../../models/capabilities/capability";
import { InvalidCapabilityPlacementException } from "../../../models/capabilities/exceptions";
import type { JsonSchema } from "../../../models/schemas/jsonSchema";

export function validatePlacementsAgainstSchema(
    placements: CapabilityPlacement[],
    sections: Record<string, JsonSchema>): void {
    const invalidCapabilityPlacementException = new InvalidCapabilityPlacementException();
    const placedKeys = new Set(placements.map(placement => placement.key));

    for (const key of Object.keys(sections).filter(key => !placedKeys.has(key))) {
        invalidCapabilityPlacementException.upsertDataList(
            key, "Key is in the agent document but has no place in the anatomy");
    }

    for (const key of [...placedKeys].filter(key => !(key in sections))) {
        invalidCapabilityPlacementException.upsertDataList(
            key, "Key has a place in the anatomy but is not in the agent document");
    }

    invalidCapabilityPlacementException.throwIfContainsErrors();
}

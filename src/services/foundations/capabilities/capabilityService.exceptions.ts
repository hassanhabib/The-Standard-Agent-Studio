// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import {
    CapabilityDependencyException,
    CapabilityValidationException,
    FailedCapabilitySchemaException,
    InvalidCapabilityPlacementException
} from "../../../models/capabilities/exceptions";

export function tryCatch<T>(returningFunction: () => T): T {
    try {
        return returningFunction();
    } catch (error) {
        if (error instanceof InvalidCapabilityPlacementException) {
            throw new CapabilityValidationException(error);
        }

        throw new CapabilityDependencyException(
            new FailedCapabilitySchemaException(error as Error));
    }
}

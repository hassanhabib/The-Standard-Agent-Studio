// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import {
    CapabilityDependencyException,
    FailedCapabilitySchemaException
} from "../../../models/capabilities/exceptions";

export function tryCatch<T>(returningFunction: () => T): T {
    try {
        return returningFunction();
    } catch (error) {
        throw new CapabilityDependencyException(
            new FailedCapabilitySchemaException(error as Error));
    }
}

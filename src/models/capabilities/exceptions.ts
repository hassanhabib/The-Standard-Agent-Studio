// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

import { Xeption } from "../xeptions/xeption";

export class InvalidCapabilityPlacementException extends Xeption {
    constructor() {
        super("The anatomy and the agent document disagree. Fix the errors and try again.");
    }
}

export class CapabilityValidationException extends Xeption {
    constructor(innerException: Xeption) {
        super("Capability validation error occurred, fix the errors and try again.", innerException);
    }
}

export class FailedCapabilitySchemaException extends Xeption {
    constructor(innerException: Error) {
        super("Failed capability schema error occurred, contact support.", innerException);
    }
}

export class CapabilityDependencyException extends Xeption {
    constructor(innerException: Xeption) {
        super("Capability dependency error occurred, contact support.", innerException);
    }
}

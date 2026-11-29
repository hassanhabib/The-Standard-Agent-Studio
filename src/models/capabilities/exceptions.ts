// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

import { Xeption } from "../xeptions/xeption";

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

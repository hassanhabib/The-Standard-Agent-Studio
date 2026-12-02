// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { Xeption } from "../xeptions/xeption";

export class InvalidRunException extends Xeption {
    constructor() {
        super("Invalid run. Please correct the errors and try again.");
    }
}

export class RunValidationException extends Xeption {
    constructor(innerException: Xeption) {
        super("Run validation error occurred, please fix the errors and try again.", innerException);
    }
}

export class FailedRunHostException extends Xeption {
    constructor(innerException: Error) {
        super("Failed run host error occurred, check that the agent host is running.", innerException);
    }
}

export class RunDependencyException extends Xeption {
    constructor(innerException: Xeption) {
        super("Run dependency error occurred, contact support.", innerException);
    }
}

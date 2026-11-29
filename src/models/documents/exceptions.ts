// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { Xeption } from "../xeptions/xeption";

export class InvalidAgentDocumentTextException extends Xeption {
    constructor(message: string, innerException?: Error) {
        super(message, innerException);
    }
}

export class DocumentSerializationValidationException extends Xeption {
    constructor(innerException: Xeption) {
        super("Document validation error occurred, fix the errors and try again.", innerException);
    }
}

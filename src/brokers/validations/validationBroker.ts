// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import Ajv2020, { type ErrorObject } from "ajv/dist/2020";
import type { JsonSchema } from "../../models/schemas/jsonSchema";

export interface IValidationBroker {
    validate(schema: JsonSchema, value: unknown): ErrorObject[];
}

export class ValidationBroker implements IValidationBroker {
    private readonly ajv = new Ajv2020({ allErrors: true, strict: false });

    public validate(schema: JsonSchema, value: unknown): ErrorObject[] {
        const validate = this.ajv.compile(schema);
        validate(value);

        return validate.errors ?? [];
    }
}

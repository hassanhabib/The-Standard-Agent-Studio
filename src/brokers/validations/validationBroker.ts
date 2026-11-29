// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import Ajv2020, { type ErrorObject, type ValidateFunction } from "ajv/dist/2020";
import type { JsonSchema } from "../../models/schemas/jsonSchema";

export interface IValidationBroker {
    validate(schema: JsonSchema, value: unknown): ErrorObject[];
}

// Each schema is compiled once and kept, so a fleet of hundreds validates without recompiling.
// A page whose host forbids run-time code cannot compile at all: it then validates nothing
// rather than failing, and the editor's own schema checks still run.
export class ValidationBroker implements IValidationBroker {
    private readonly ajv = new Ajv2020({ allErrors: true, strict: false });
    private readonly compiled = new WeakMap<object, ValidateFunction | null>();

    public validate(schema: JsonSchema, value: unknown): ErrorObject[] {
        let validate = this.compiled.get(schema as object);

        if (validate === undefined) {
            try {
                validate = this.ajv.compile(schema);
            } catch (error) {
                if (error instanceof EvalError || /unsafe-eval|Content Security Policy/i.test(String(error))) {
                    validate = null;
                } else {
                    throw error;
                }
            }

            this.compiled.set(schema as object, validate);
        }

        if (!validate) {
            return [];
        }

        validate(value);

        return validate.errors ?? [];
    }
}

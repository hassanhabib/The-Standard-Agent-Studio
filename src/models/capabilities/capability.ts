// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

import type { JsonSchema } from "../schemas/jsonSchema";
import type { Nature, Region, Way } from "./nature";

// Where a document key lives in the anatomy, and what the builder calls it in code.
export interface CapabilityPlacement {
    key: string;
    title: string;
    nature: Nature;
    region: Region;
    companionOf?: string;
    csharpVerb?: string;
    pythonVerb?: string;
    codeOnlyWays?: Way[];
}

// A placement joined with the schema section that validates it.
export interface Capability extends CapabilityPlacement {
    description: string;
    schema: JsonSchema;
    example: unknown;
}

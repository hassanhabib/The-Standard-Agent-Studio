// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

import type { JsonSchema } from "../schemas/jsonSchema";
import type { Nature, Region } from "./nature";

// Where a document key lives in the anatomy, and what the builder calls it in code: the Local
// verb the document maps to, and the External (a provider) and Custom (your code) verbs, which
// only code can reach.
export interface CapabilityPlacement {
    key: string;
    title: string;
    nature: Nature;
    region: Region;
    companionOf?: string;
    csharpVerb?: string;
    pythonVerb?: string;
    externalVerb?: string;
    customVerb?: string;
}

// A placement joined with the schema section that validates it.
export interface Capability extends CapabilityPlacement {
    description: string;
    schema: JsonSchema;
    example: unknown;
}

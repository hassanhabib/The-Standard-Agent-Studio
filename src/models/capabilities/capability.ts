// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Ring } from "../layouts/polarLayout";
import type { JsonSchema } from "../schemas/jsonSchema";
import type { Nature } from "./nature";

// Where a document key stands on the map, and what the builder calls it in code: the Local
// verb the document maps to, and the External (a provider) and Custom (your code) verbs, which
// only code can reach. A companion is a setting of another building rather than one of its own.
export interface CapabilityPlacement {
    key: string;
    title: string;
    building: string;
    nature: Nature;
    ring: Ring;
    companionOf?: string;
    csharpVerb?: string;
    pythonVerb?: string;
    externalVerb?: string;
    customVerb?: string;
}

// A placement joined with the schema section that validates it. A key the schema has and no
// placement knows (a newer framework than this studio) is placed on the frontier, inferred.
export interface Capability extends CapabilityPlacement {
    description: string;
    schema: JsonSchema;
    example: unknown;
    inferred?: boolean;
}

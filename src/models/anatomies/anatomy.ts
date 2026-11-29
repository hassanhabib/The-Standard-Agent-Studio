// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Capability } from "../capabilities/capability";
import type { Nature, Region } from "../capabilities/nature";
import type { JsonValue } from "../documents/agentDocument";
import type { DocumentIssue } from "../documents/documentIssue";
import type { Readiness } from "../readiness/readiness";

// One capability's place in the anatomy: filled when the document holds its key, ghosted
// (opt-in) when it does not. Companion settings (citeKnowledge beside knowledge) ride along.
export interface CapabilitySlot {
    capability: Capability;
    present: boolean;
    value?: JsonValue;
    issues: DocumentIssue[];
    companions: CapabilitySlot[];
}

export interface AnatomyRegion {
    region: Region;
    slots: CapabilitySlot[];
}

export interface AnatomyNature {
    nature: Nature;
    step: string;
    regions: AnatomyRegion[];
}

// The agent drawn as what it is: an identity, the three natures in loop order, the loop's own
// bounds, and the boundary every model call and decision crosses.
export interface Anatomy {
    identity: CapabilitySlot[];
    natures: AnatomyNature[];
    loop: CapabilitySlot[];
    boundary: CapabilitySlot[];
    issues: DocumentIssue[];
    readiness: Readiness;
}

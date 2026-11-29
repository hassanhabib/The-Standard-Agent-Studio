// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Capability } from "../capabilities/capability";
import type { PlacedSource } from "../frontiers/source";
import type { JsonValue } from "../documents/agentDocument";
import type { DocumentIssue } from "../documents/documentIssue";
import type { PolarSlot } from "../layouts/polarLayout";
import type { Readiness } from "../readiness/readiness";

// One capability's state in the document: built when the document holds its key, dormant
// when it does not.
export interface CapabilityState {
    capability: Capability;
    present: boolean;
    value?: JsonValue;
    issues: DocumentIssue[];
}

// A building on the map: a capability at its fixed slot, with the settings that ride on it.
export interface Building extends CapabilityState {
    slot: PolarSlot;
    companions: CapabilityState[];
}

export interface Assessment {
    issues: DocumentIssue[];
    readiness: Readiness;
}

// The whole map: the HQ at the centre, every building at its slot, and what the document's
// assessment says. Without telemetry or an audit trail the run cannot be seen: the fog stays.
export interface StudioMap extends Assessment {
    hq: Building;
    buildings: Building[];
    fogged: boolean;
    sources: PlacedSource[];
}

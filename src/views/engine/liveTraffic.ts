// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { FleetMember } from "../../models/fleets/fleetMember";
import type { RunEvent } from "../../models/runs/runEvent";
import type { StudioMap } from "../../models/studios/studioMap";
import type { TrafficEvent } from "./traffic";

export class LiveTraffic {
    public beginRun(member: FleetMember, map: StudioMap, prompt: string): TrafficEvent[] {
        return [];
    }

    public translate(member: FleetMember, event: RunEvent, map: StudioMap): TrafficEvent[] {
        return [];
    }
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { IAgentHostBroker } from "../../../brokers/agentHosts/agentHostBroker";
import type { FleetMember } from "../../../models/fleets/fleetMember";
import type { RunEvent } from "../../../models/runs/runEvent";

export interface IRunService {
    streamRunAsync(member: FleetMember, prompt: string): AsyncGenerator<RunEvent>;
    retrieveHeartbeatAsync(member: FleetMember): Promise<string>;
}

export class RunService implements IRunService {
    constructor(private readonly agentHostBroker: IAgentHostBroker) { }

    public async *streamRunAsync(member: FleetMember, prompt: string): AsyncGenerator<RunEvent> {
        throw new Error("not implemented");
    }

    public async retrieveHeartbeatAsync(member: FleetMember): Promise<string> {
        throw new Error("not implemented");
    }
}

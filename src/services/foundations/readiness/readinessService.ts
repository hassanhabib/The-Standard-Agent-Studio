// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { IProfileBroker } from "../../../brokers/profiles/profileBroker";
import type { AgentDocument } from "../../../models/documents/agentDocument";
import type { Readiness } from "../../../models/readiness/readiness";

export interface IReadinessService {
    retrieveReadiness(document: AgentDocument): Readiness;
}

export class ReadinessService implements IReadinessService {
    constructor(private readonly profileBroker: IProfileBroker) { }

    public retrieveReadiness(document: AgentDocument): Readiness {
        throw new Error("Not implemented");
    }
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { AgentDocument } from "../../../models/documents/agentDocument";
import type { Source } from "../../../models/frontiers/source";

export interface ISourceService {
    retrieveAllSources(document: AgentDocument): Source[];
}

export class SourceService implements ISourceService {
    public retrieveAllSources(_document: AgentDocument): Source[] {
        return [];
    }
}

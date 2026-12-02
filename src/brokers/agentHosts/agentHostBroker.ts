// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

export interface IAgentHostBroker {
    postStreamAsync(hostUrl: string, body: string): Promise<Response>;
    getHeartbeatAsync(hostUrl: string): Promise<Response>;
}

// The agent hosts, reached through the Studio's own origin: the dev server forwards
// /agent-hosts to the host named in X-Agent-Host, because a host does not answer other origins.
export class AgentHostBroker implements IAgentHostBroker {
    public postStreamAsync(hostUrl: string, body: string): Promise<Response> {
        return fetch("agent-hosts/api/V1/agents/streams", {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Agent-Host": hostUrl },
            body
        });
    }

    public getHeartbeatAsync(hostUrl: string): Promise<Response> {
        return fetch("agent-hosts/api/home", { headers: { "X-Agent-Host": hostUrl } });
    }
}

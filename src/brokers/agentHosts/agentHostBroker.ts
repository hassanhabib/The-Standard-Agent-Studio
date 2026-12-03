// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

export interface IAgentHostBroker {
    postStreamAsync(hostUrl: string, body: string): Promise<Response>;
    getHeartbeatAsync(hostUrl: string): Promise<Response>;
}

// The agent hosts, reached straight from the page: the host answers only when it names the
// page's origin (Host:Cors:Origins), and a page served over https reaches https hosts only.
export class AgentHostBroker implements IAgentHostBroker {
    public postStreamAsync(hostUrl: string, body: string): Promise<Response> {
        return fetch(`${hostUrl}/api/V1/agents/streams`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body
        });
    }

    public getHeartbeatAsync(hostUrl: string): Promise<Response> {
        return fetch(`${hostUrl}/api/home`);
    }
}

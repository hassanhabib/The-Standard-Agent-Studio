// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { IAgentHostBroker } from "./agentHostBroker";

// The agent hosts, reached through the dev server's own origin: it forwards /agent-hosts to
// the host named in X-Agent-Host, so any host answers in development, named origins or not.
export class ProxiedAgentHostBroker implements IAgentHostBroker {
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

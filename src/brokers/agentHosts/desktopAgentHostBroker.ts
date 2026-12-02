// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { IAgentHostBroker } from "./agentHostBroker";

// What the desktop shell's preload bridge hands the page: a request the shell makes from its
// own process, where no origin applies, told back as its status, its chunks and its end.
export interface DesktopHostRequest {
    hostUrl: string;
    path: string;
    method: "GET" | "POST";
    body?: string;
}

export interface DesktopHostListener {
    onStatus: (status: number) => void;
    onChunk: (text: string) => void;
    onEnd: () => void;
    onError: (message: string) => void;
}

export interface DesktopAgentHosts {
    request(request: DesktopHostRequest, listener: DesktopHostListener): void;
}

// The agent hosts, reached through the desktop shell, so the desktop app reaches any host the
// machine can, as the dev server does.
export class DesktopAgentHostBroker implements IAgentHostBroker {
    constructor(private readonly agentHosts: DesktopAgentHosts) { }

    public postStreamAsync(hostUrl: string, body: string): Promise<Response> {
        return this.requestAsync({ hostUrl, path: "/api/V1/agents/streams", method: "POST", body });
    }

    public getHeartbeatAsync(hostUrl: string): Promise<Response> {
        return this.requestAsync({ hostUrl, path: "/api/home", method: "GET" });
    }

    private requestAsync(request: DesktopHostRequest): Promise<Response> {
        return new Promise((resolve, reject) => {
            const encoder = new TextEncoder();
            let push: ReadableStreamDefaultController<Uint8Array>;
            const body = new ReadableStream<Uint8Array>({ start: controller => { push = controller; } });

            this.agentHosts.request(request, {
                onStatus: status => resolve(new Response(body, { status })),
                onChunk: text => push.enqueue(encoder.encode(text)),
                onEnd: () => push.close(),
                onError: message => {
                    reject(new Error(message));
                    push.error(new Error(message));
                }
            });
        });
    }
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it, vi } from "vitest";
import type { IAgentHostBroker } from "../../../../src/brokers/agentHosts/agentHostBroker";
import type { FleetMember } from "../../../../src/models/fleets/fleetMember";
import { FailedRunHostException, InvalidRunException, RunDependencyException, RunValidationException } from "../../../../src/models/runs/exceptions";
import type { RunEvent } from "../../../../src/models/runs/runEvent";
import { RunService } from "../../../../src/services/foundations/runs/runService";

const member: FleetMember = { id: "bigb-1", name: "Scout", url: "http://localhost:5101", primary: true, remote: false };

// The stream as a host writes it, cut into chunks that split frames and lines on purpose.
const responseOf = (...chunks: string[]): Response => {
    const encoder = new TextEncoder();

    return new Response(new ReadableStream({
        start(controller) {
            chunks.forEach(chunk => controller.enqueue(encoder.encode(chunk)));
            controller.close();
        }
    }));
};

const collect = async (events: AsyncGenerator<RunEvent>): Promise<RunEvent[]> => {
    const all: RunEvent[] = [];

    for await (const event of events) {
        all.push(event);
    }

    return all;
};

describe("RunService", () => {
    it("ShouldReadTheErrorFrameThatEndsAFaultedRunAsync", async () => {
        // given
        const broker: IAgentHostBroker = {
            postStreamAsync: vi.fn().mockResolvedValue(responseOf(
                "event: Thinking\ndata: FINAL:\n\n",
                "event: Error\ndata: The brain answered 502 Bad Gateway.\n"
                    + "failure: {\"category\":\"Dependency\",\"code\":\"dependency_failed\",\"message\":\"The brain answered 502 Bad Gateway.\"}\n\n")),
            getHeartbeatAsync: vi.fn()
        };

        const service = new RunService(broker);

        // when
        const actualEvents = await collect(service.streamRunAsync(member, "hello"));

        // then
        expect(actualEvents).toEqual([
            { type: "Thinking", content: "FINAL:" },
            {
                type: "Error",
                content: "The brain answered 502 Bad Gateway.",
                failure: { category: "Dependency", code: "dependency_failed", message: "The brain answered 502 Bad Gateway." }
            }
        ]);
    });

    it("ShouldStreamTheRunFrameByFrameWithItsSignalsAsync", async () => {
        // given
        const broker: IAgentHostBroker = {
            postStreamAsync: vi.fn().mockResolvedValue(responseOf(
                "event: Status\ndata: gate accepted the request\nsignal: {\"kind\":\"GateAc",
                "cepted\",\"subjects\":[],\"callId\":null,\"reason\":null}\n\nevent: Thinking\ndata: FINAL:\n\n",
                "event: Response\ndata: first line\ndata: second line\n\n")),
            getHeartbeatAsync: vi.fn()
        };

        const service = new RunService(broker);

        // when
        const actualEvents = await collect(service.streamRunAsync(member, "hello"));

        // then
        expect(actualEvents).toEqual([
            { type: "Status", content: "gate accepted the request", signal: { kind: "GateAccepted", subjects: [], callId: null, reason: null } },
            { type: "Thinking", content: "FINAL:" },
            { type: "Response", content: "first line\nsecond line" }
        ]);

        expect(broker.postStreamAsync).toHaveBeenCalledWith("http://localhost:5101", JSON.stringify({ prompt: "hello" }));
    });

    it("ShouldThrowValidationExceptionOnStreamIfPromptOrHostIsInvalidAsync", async () => {
        // given
        const broker: IAgentHostBroker = { postStreamAsync: vi.fn(), getHeartbeatAsync: vi.fn() };
        const service = new RunService(broker);
        const invalidMember: FleetMember = { ...member, url: "not a url" };

        // when
        const actualError = await collect(service.streamRunAsync(invalidMember, " ")).catch(error => error);

        // then
        expect(actualError).toBeInstanceOf(RunValidationException);
        expect(actualError.innerException).toBeInstanceOf(InvalidRunException);

        expect(Object.fromEntries(actualError.innerException.data)).toEqual({
            prompt: ["Text is required"],
            url: ["Url must be an http or https address"]
        });

        expect(broker.postStreamAsync).not.toHaveBeenCalled();
    });

    it("ShouldThrowDependencyExceptionOnStreamIfTheHostFailsAsync", async () => {
        // given
        const broker: IAgentHostBroker = {
            postStreamAsync: vi.fn().mockResolvedValue(new Response("connect ECONNREFUSED", { status: 502 })),
            getHeartbeatAsync: vi.fn()
        };

        const service = new RunService(broker);

        // when
        const actualError = await collect(service.streamRunAsync(member, "hello")).catch(error => error);

        // then
        expect(actualError).toBeInstanceOf(RunDependencyException);
        expect(actualError.innerException).toBeInstanceOf(FailedRunHostException);
        expect(actualError.innerException.innerException.message).toBe("502 connect ECONNREFUSED");
    });

    it("ShouldRetrieveTheHeartbeatOfAMemberAsync", async () => {
        // given
        const broker: IAgentHostBroker = {
            postStreamAsync: vi.fn(),
            getHeartbeatAsync: vi.fn().mockResolvedValue(new Response("The Standard Agent is alive."))
        };

        const service = new RunService(broker);

        // when
        const actualHeartbeat = await service.retrieveHeartbeatAsync(member);

        // then
        expect(actualHeartbeat).toBe("The Standard Agent is alive.");
        expect(broker.getHeartbeatAsync).toHaveBeenCalledWith("http://localhost:5101");
    });

    it("ShouldReachTheHostWithoutTheTrailingSlashItsAddressWasWrittenWithAsync", async () => {
        // given
        const broker: IAgentHostBroker = {
            postStreamAsync: vi.fn().mockResolvedValue(responseOf("event: Response\ndata: hi\n\n")),
            getHeartbeatAsync: vi.fn().mockResolvedValue(new Response("alive"))
        };

        const service = new RunService(broker);
        const slashed: FleetMember = { ...member, url: "http://192.168.0.179:5101//" };

        // when
        await collect(service.streamRunAsync(slashed, "hello"));
        await service.retrieveHeartbeatAsync(slashed);

        // then
        expect(broker.postStreamAsync).toHaveBeenCalledWith("http://192.168.0.179:5101", JSON.stringify({ prompt: "hello" }));
        expect(broker.getHeartbeatAsync).toHaveBeenCalledWith("http://192.168.0.179:5101");
    });
});

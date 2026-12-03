// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { IAgentHostBroker } from "../../../brokers/agentHosts/agentHostBroker";
import type { FleetMember } from "../../../models/fleets/fleetMember";
import {
    FailedRunHostException,
    InvalidRunException,
    RunDependencyException,
    RunValidationException
} from "../../../models/runs/exceptions";
import type { RunEvent, RunFailure, RunSignal } from "../../../models/runs/runEvent";

export interface IRunService {
    streamRunAsync(member: FleetMember, prompt: string): AsyncGenerator<RunEvent>;
    retrieveHeartbeatAsync(member: FleetMember): Promise<string>;
}

// A real run, as the host streams it: server-sent frames read as they arrive, each one the
// event's kind, its content, and the decision it voices when it voices one.
export class RunService implements IRunService {
    constructor(private readonly agentHostBroker: IAgentHostBroker) { }

    public async *streamRunAsync(member: FleetMember, prompt: string): AsyncGenerator<RunEvent> {
        this.validateRun(member, prompt);
        const response = await this.tryCatchHost(() => this.agentHostBroker.postStreamAsync(this.addressOf(member), JSON.stringify({ prompt })));
        const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
        let pending = "";

        while (true) {
            const { done, value } = await this.tryCatchHost(() => reader.read());
            pending = (pending + (value ?? "")).replace(/\r\n?/g, "\n");
            const frames = pending.split("\n\n");
            pending = done ? "" : frames.pop() ?? "";

            for (const frame of frames.filter(each => each.trim().length > 0)) {
                yield this.toRunEvent(frame);
            }

            if (done) {
                return;
            }
        }
    }

    public async retrieveHeartbeatAsync(member: FleetMember): Promise<string> {
        this.validateRun(member, "heartbeat");
        const response = await this.tryCatchHost(() => this.agentHostBroker.getHeartbeatAsync(this.addressOf(member)));

        return this.tryCatchHost(() => response.text());
    }

    // A host is one address whether or not it was written with a trailing slash.
    private addressOf(member: FleetMember): string {
        return member.url.replace(/\/+$/, "");
    }

    private toRunEvent(frame: string): RunEvent {
        const fields = frame.split("\n").map(line => {
            const colon = line.indexOf(":");

            return colon < 0
                ? { name: line, value: "" }
                : { name: line.slice(0, colon), value: line.slice(colon + 1).replace(/^ /, "") };
        });

        const type = fields.find(field => field.name === "event")?.value ?? "message";
        const content = fields.filter(field => field.name === "data").map(field => field.value).join("\n");
        const signalField = fields.find(field => field.name === "signal");
        const failureField = fields.find(field => field.name === "failure");

        return {
            type,
            content,
            ...(signalField ? { signal: JSON.parse(signalField.value) as RunSignal } : {}),
            ...(failureField ? { failure: JSON.parse(failureField.value) as RunFailure } : {})
        };
    }

    // A host that cannot be reached and one that answers with a failure are the same to the
    // Studio: the run did not happen, and the status says why.
    private async tryCatchHost<T>(call: () => Promise<T>): Promise<T> {
        try {
            const result = await call();

            if (result instanceof Response && !result.ok) {
                throw new Error(`${result.status} ${await result.text()}`);
            }

            return result;
        } catch (error) {
            throw new RunDependencyException(new FailedRunHostException(error as Error));
        }
    }

    private validateRun(member: FleetMember, prompt: string): void {
        const invalidRunException = new InvalidRunException();

        if (!prompt || prompt.trim().length === 0) {
            invalidRunException.upsertDataList("prompt", "Text is required");
        }

        if (!/^https?:\/\/[^\s]+$/i.test(member?.url ?? "")) {
            invalidRunException.upsertDataList("url", "Url must be an http or https address");
        }

        try {
            invalidRunException.throwIfContainsErrors();
        } catch (error) {
            throw new RunValidationException(error as InvalidRunException);
        }
    }
}

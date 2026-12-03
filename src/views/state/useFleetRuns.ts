// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { create } from "zustand";
import type { FleetMember } from "../../models/fleets/fleetMember";
import type { StudioMap } from "../../models/studios/studioMap";
import type { IRunService } from "../../services/foundations/runs/runService";
import { LiveTraffic } from "../engine/liveTraffic";
import { emitLive } from "./liveBus";

export type MemberState = "unknown" | "alive" | "down" | "running" | "answered" | "failed";

export interface MemberStatus {
    state: MemberState;
    text: string;
    judge?: "accepted" | "rejected";
}

interface FleetRunsState {
    statuses: Record<string, MemberStatus>;
    report: (id: string, status: MemberStatus) => void;
}

// What each watched agent last said: alive, running, its answer, or why it failed. Every view
// that starts a run - the fleet panel, Play / Test, the command box - reads and writes it here.
export const useFleetRuns = create<FleetRunsState>(set => ({
    statuses: {},
    report: (id, status) => set(state => ({ statuses: { ...state.statuses, [id]: status } }))
}));

const traffic = new LiveTraffic();

const report = (id: string, status: MemberStatus) => useFleetRuns.getState().report(id, status);

export function describeRunError(error: unknown): string {
    const inner = (error as { innerException?: { innerException?: Error; data?: Map<string, string[]> } })?.innerException;
    const reasons = inner?.data ? [...inner.data.values()].flat() : [];

    return reasons.length
        ? reasons.join("; ")
        : inner?.innerException?.message ?? (error as Error)?.message ?? "The run failed.";
}

export function checkMember(runs: IRunService, member: FleetMember): Promise<void> {
    return runs.retrieveHeartbeatAsync(member)
        .then(text => report(member.id, { state: "alive", text }))
        .catch(error => report(member.id, { state: "down", text: describeRunError(error) }));
}

// One real run: the prompt leaves, every frame the host streams is drawn as it arrives, and
// the answer - or why there was none - is kept for the member.
export async function runMember(runs: IRunService, member: FleetMember, prompt: string, mapOf: () => StudioMap): Promise<string> {
    report(member.id, { state: "running", text: "Running…" });
    emitLive(traffic.beginRun(member, mapOf(), prompt));
    let answer = "";
    let judge: MemberStatus["judge"];
    let failure = "";

    try {
        for await (const event of runs.streamRunAsync(member, prompt)) {
            emitLive(traffic.translate(member, event, mapOf()));

            if (event.signal?.kind === "JudgeAccepted") {
                judge = "accepted";
            } else if (event.signal?.kind === "JudgeRejected") {
                judge = "rejected";
            }

            if (event.type === "Response") {
                answer += event.content;
            }

            // The host ended a faulted run with an Error frame (SPEC.md §4.14.3): its reason is
            // the run's failure, rather than "the other side closed".
            if (event.type === "Error") {
                failure = event.content || "The run failed.";
            }
        }

        if (failure) {
            report(member.id, { state: "failed", text: failure });

            return failure;
        }

        const text = answer || "The run ended without an answer.";
        report(member.id, { state: "answered", text, judge });

        return text;
    } catch (error) {
        const text = describeRunError(error);
        report(member.id, { state: "failed", text });

        return text;
    }
}

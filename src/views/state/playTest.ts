// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { MemberStatus } from "./useFleetRuns";

// Play / Test asks every watched agent to say who it is in its own words, so an agent whose
// judge names what every answer must contain can still pass with an answer in role.
export const playTestPrompt = "Introduce yourself in one sentence: who you are and what you help with.";

// What Play / Test tells the operator: how many agents answered, and how many final answers
// their judges turned down, since a turned-down answer is still an answer but not a good one.
export function describePlayTest(fleetSize: number, statuses: MemberStatus[]): string {
    const answered = statuses.filter(status => status.state === "answered").length;
    const rejected = statuses.filter(status => status.state === "answered" && status.judge === "rejected").length;
    const agents = fleetSize === 1 ? "agent" : "agents";
    const missing = answered < fleetSize ? "; the Live Fleet says why the others did not" : "";
    const failed = statuses.filter(status => status.state === "failed");

    // Why the failed runs failed, each reason once: the host's own words, such as the brain's
    // 502, so the notice alone says what went wrong.
    const reasons = [...new Set(failed.map(status => status.text.trim()).filter(text => text.length > 0))]
        .map(reason => /[.!?]$/.test(reason) ? reason : `${reason}.`);

    const failures = reasons.length ? ` ${failed.length} failed: ${reasons.join(" ")}` : "";

    const judged = rejected
        ? ` The judge turned down ${rejected} final ${rejected === 1 ? "answer: check that agent's" : "answers: check those agents'"} ruleJudge patterns.`
        : "";

    return `Play / Test: ${answered} of ${fleetSize} ${agents} answered a real run${missing}.${failures}${judged}`;
}

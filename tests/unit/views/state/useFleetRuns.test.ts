// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it } from "vitest";
import type { FleetMember } from "../../../../src/models/fleets/fleetMember";
import type { RunEvent } from "../../../../src/models/runs/runEvent";
import type { StudioMap } from "../../../../src/models/studios/studioMap";
import type { IRunService } from "../../../../src/services/foundations/runs/runService";
import { runMember, useFleetRuns } from "../../../../src/views/state/useFleetRuns";

const member: FleetMember = { id: "scout", name: "Scout", url: "http://localhost:5101", primary: false, remote: false };
const map = { buildings: [], sources: [] } as unknown as StudioMap;

const runsOf = (...events: RunEvent[]): IRunService => ({
    async *streamRunAsync() {
        yield* events;
    },
    retrieveHeartbeatAsync: async () => "alive"
});

describe("useFleetRuns", () => {
    it("ShouldReportTheReasonAFaultedRunGaveAsItsFailure", async () => {
        // given
        const runs = runsOf(
            { type: "Thinking", content: "FINAL:" },
            {
                type: "Error",
                content: "The brain answered 502 Bad Gateway.",
                failure: { category: "Dependency", code: "dependency_failed", message: "The brain answered 502 Bad Gateway." }
            });

        // when
        const actualText = await runMember(runs, member, "hello", () => map);

        // then
        expect(actualText).toEqual("The brain answered 502 Bad Gateway.");

        expect(useFleetRuns.getState().statuses[member.id]).toEqual({
            state: "failed",
            text: "The brain answered 502 Bad Gateway."
        });
    });
});

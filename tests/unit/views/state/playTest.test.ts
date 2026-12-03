// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it } from "vitest";
import { describePlayTest } from "../../../../src/views/state/playTest";
import type { MemberStatus } from "../../../../src/views/state/useFleetRuns";

const answered = (judge?: "accepted" | "rejected"): MemberStatus => ({ state: "answered", text: "I am Scout.", judge });

describe("PlayTest", () => {
    it("ShouldSayHowManyAgentsAnsweredWhenTheJudgeAcceptedEveryAnswer", () => {
        // given
        const statuses = [answered("accepted"), answered("accepted"), answered()];

        // when
        const actualNotice = describePlayTest(3, statuses);

        // then
        expect(actualNotice).toEqual("Play / Test: 3 of 3 agents answered a real run.");
    });

    it("ShouldSayHowManyFinalAnswersTheJudgeTurnedDown", () => {
        // given
        const statuses = [answered("accepted"), answered("rejected"), { state: "failed", text: "Down" } as MemberStatus];

        // when
        const actualNotice = describePlayTest(4, statuses);

        // then
        expect(actualNotice).toEqual(
            "Play / Test: 2 of 4 agents answered a real run; the Live Fleet says why the others did not. " +
            "The judge turned down 1 final answer: check that agent's ruleJudge patterns.");
    });

    it("ShouldSpeakOfOneAgentInTheSingular", () => {
        // given
        const statuses = [answered("accepted")];

        // when
        const actualNotice = describePlayTest(1, statuses);

        // then
        expect(actualNotice).toEqual("Play / Test: 1 of 1 agent answered a real run.");
    });
});

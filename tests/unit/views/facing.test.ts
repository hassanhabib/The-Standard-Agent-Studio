// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it } from "vitest";
import { facingOf, facings } from "../../../src/views/engine/spriteAtlas";

describe("facingOf", () => {
    it("ShouldFaceTheNearestOfEightHeadingsOnScreen", () => {
        const cases: [number, number, string][] = [
            [0, -1, "N"], [1, -1, "NE"], [1, 0, "E"], [1, 1, "SE"],
            [0, 1, "S"], [-1, 1, "SW"], [-1, 0, "W"], [-1, -1, "NW"], [10, -1, "E"]];

        for (const [dx, dy, expected] of cases) {
            expect(facings[facingOf(dx, dy)]).toBe(expected);
        }
    });
});

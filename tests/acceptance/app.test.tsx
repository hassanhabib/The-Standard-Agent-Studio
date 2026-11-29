// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../../src/views/App";

afterEach(() => {
    cleanup();
    localStorage.clear();
});

describe("App", () => {
    it("ShouldStartFromABrainAndAddACapabilityToItsNature", () => {
        // given
        render(<App />);
        const anatomy = screen.getByRole("region", { name: "Agent anatomy" });

        // when
        fireEvent.click(within(screen.getByRole("complementary", { name: "Capabilities" }))
            .getByRole("button", { name: /^Skills/ }));

        // then
        expect(within(anatomy).getByRole("button", { name: /Brain/ })).toBeTruthy();
        fireEvent.click(screen.getByRole("tab", { name: "Document" }));
        expect(screen.getByText(/"skills": "Skills"/)).toBeTruthy();
    });
});

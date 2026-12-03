// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { MemberStatus } from "./useFleetRuns";

// Play / Test asks every watched agent to say who it is in its own words, so an agent whose
// judge names what every answer must contain can still pass with an answer in role.
export const playTestPrompt = "Introduce yourself in one sentence: who you are and what you help with.";

export function describePlayTest(fleetSize: number, statuses: MemberStatus[]): string {
    throw new Error("Not implemented");
}

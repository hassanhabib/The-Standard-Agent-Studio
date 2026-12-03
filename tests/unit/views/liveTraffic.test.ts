// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it } from "vitest";
import type { FleetMember } from "../../../src/models/fleets/fleetMember";
import type { RunEvent } from "../../../src/models/runs/runEvent";
import type { StudioMap } from "../../../src/models/studios/studioMap";
import { LiveTraffic } from "../../../src/views/engine/liveTraffic";

const building = (key: string) => ({ capability: { key }, present: true }) as unknown as StudioMap["buildings"][number];

const map = {
    buildings: [building("gate"), building("judge"), building("skills"), building("redact")],
    sources: [{ id: "model:LLooMA2.0 · api.peerllm.com", kind: "model", ownerKey: "brain" }]
} as unknown as StudioMap;

const primary: FleetMember = { id: "bigb", name: "Scout", url: "http://localhost:5101", primary: true, remote: false };
const ally: FleetMember = { id: "spark", name: "Ranger", url: "http://192.168.0.179:5101", primary: false, remote: true };

const signal = (kind: string, subjects: string[] = []): RunEvent =>
    ({ type: "Status", content: kind, signal: { kind, subjects, callId: null, reason: null } });

describe("LiveTraffic", () => {
    it("ShouldDrawThePrimaryAgentsRealRunThroughItsBuildings", () => {
        // given
        const traffic = new LiveTraffic();

        const events: RunEvent[] = [
            signal("GateAccepted"),
            signal("Recalled", ["skills"]),
            signal("Redacted", ["EMAIL"]),
            { type: "Thinking", content: "FINAL:" },
            { type: "Thinking", content: "Hello" },
            signal("JudgeAccepted"),
            { type: "Usage", content: "43" },
            { type: "Response", content: "Hello" }
        ];

        // when
        const actualEvents = [
            ...traffic.beginRun(primary, map, "hi"),
            ...events.flatMap(event => traffic.translate(primary, event, map))
        ];

        // then
        expect(actualEvents.map(event => [event.kind, event.from, event.to, event.denied ?? false])).toEqual([
            ["Prompt", "operator", "building:gate", false],
            ["GateAccepted", "building:gate", "hq", false],
            ["Recalled", "building:skills", "hq", false],
            ["Redacted", "hq", "building:redact", false],
            ["Thinking", "hq", "source:model:LLooMA2.0 · api.peerllm.com", false],
            ["JudgeAccepted", "hq", "building:judge", false],
            ["Response", "hq", "operator", false]
        ]);
    });

    it("ShouldDrawAWatchedAgentsRealRunAtItsPlaceInTheFleet", () => {
        // given
        const traffic = new LiveTraffic();

        // when
        const actualEvents = [
            ...traffic.beginRun(ally, map, "hi"),
            ...traffic.translate(ally, signal("GateRefused"), map),
            ...traffic.translate(ally, { type: "Response", content: "refused" }, map)
        ];

        // then
        expect(actualEvents.map(event => [event.kind, event.from, event.to, event.denied ?? false, event.label])).toEqual([
            ["Prompt", "operator", "source:fleet:spark", false, "Ranger: prompt sent"],
            ["GateRefused", "source:fleet:spark", "source:fleet:spark", true, "Ranger: GateRefused"],
            ["Response", "source:fleet:spark", "operator", false, "Ranger: refused"]
        ]);
    });

    it("ShouldDrawAFaultedRunAsARefusalFromTheModelWithItsReason", () => {
        // given
        const traffic = new LiveTraffic();

        const error: RunEvent = {
            type: "Error",
            content: "The brain answered 502 Bad Gateway.",
            failure: { category: "Dependency", code: "dependency_failed", message: "The brain answered 502 Bad Gateway." }
        };

        // when
        const actualPrimary = traffic.translate(primary, error, map);
        const actualAlly = traffic.translate(ally, error, map);

        // then
        expect(actualPrimary.map(event => [event.kind, event.from, event.to, event.denied ?? false, event.label])).toEqual([
            ["RunFailed", "source:model:LLooMA2.0 · api.peerllm.com", "hq", true, "Run failed: The brain answered 502 Bad Gateway."]
        ]);

        expect(actualAlly.map(event => [event.kind, event.from, event.to, event.denied ?? false, event.label])).toEqual([
            ["RunFailed", "source:fleet:spark", "source:fleet:spark", true, "Ranger: run failed: The brain answered 502 Bad Gateway."]
        ]);
    });
});

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { describe, expect, it } from "vitest";
import type { AgentDocument } from "../../../../src/models/documents/agentDocument";
import { SourceService } from "../../../../src/services/foundations/sources/sourceService";

const service = new SourceService();

describe("SourceService", () => {
    it("ShouldRetrieveEverySourceTheDocumentReaches", () => {
        // given
        const model = { apiUrl: "https://api.example.com/v1/", model: "m1" };

        const document: AgentDocument = {
            brain: model,
            gate: model,
            judge: { apiUrl: "https://judge.example.com/v1/", model: "j1" },
            skills: ["Skills", "Shared/Skills"],
            knowledge: { path: "Knowledge", maxResults: 3 },
            memory: "memory.txt",
            sessions: { path: "sessions" },
            mcp: ["https://mcp.example.com/", { endpointUrl: "https://files.example.com/mcp" }, { command: "npx", arguments: ["server"] }],
            agents: [{ name: "billing" }, "Agents/support.json"],
            audit: "audit.jsonl",
            telemetry: true,
            logTo: { path: "log.txt" }
        };

        // when
        const actualSources = service.retrieveAllSources(document);

        // then
        expect(actualSources.map(source => [source.kind, source.label, source.ownerKey, source.nature])).toEqual([
            ["model", "m1 · api.example.com", "brain", "Identity"],
            ["model", "j1 · judge.example.com", "judge", "Identity"],
            ["skills", "Skills", "skills", "Data"],
            ["skills", "Shared/Skills", "skills", "Data"],
            ["knowledge", "Knowledge", "knowledge", "Data"],
            ["memory", "memory.txt", "memory", "Data"],
            ["sessions", "sessions", "sessions", "Data"],
            ["mcp", "mcp.example.com", "mcp", "Direction"],
            ["mcp", "files.example.com", "mcp", "Direction"],
            ["mcp", "npx server", "mcp", "Direction"],
            ["agent", "billing", "agents", "Direction"],
            ["agent", "Agents/support.json", "agents", "Direction"],
            ["sink", "audit.jsonl", "audit", "Decision"],
            ["sink", "OpenTelemetry", "telemetry", "Decision"],
            ["sink", "log.txt", "logTo", "Decision"]
        ]);

        expect(actualSources.find(source => source.label === "billing")?.agentIndex).toBe(0);
        expect(new Set(actualSources.map(source => source.id)).size).toBe(actualSources.length);
    });

    it("ShouldRetrieveEachDepotWithItsEntryAndWhetherItIsRemote", () => {
        // given
        const document: AgentDocument = {
            skills: ["Skills", "https://skills.example.com/team/pack"],
            mcp: ["https://mcp.example.com/", { command: "npx", arguments: ["server"] }]
        };

        // when
        const actualSources = service.retrieveAllSources(document);

        // then
        expect(actualSources.map(source => [source.label, source.entryIndex, source.remote])).toEqual([
            ["Skills", 0, false],
            ["skills.example.com/team/pack", 1, true],
            ["mcp.example.com", 0, true],
            ["npx server", 1, false]
        ]);
    });

    it("ShouldRetrieveASingleDepotAsTheFirstEntry", () => {
        // given
        const document: AgentDocument = { skills: "Skills", mcp: "https://mcp.example.com/" };

        // when
        const actualSources = service.retrieveAllSources(document);

        // then
        expect(actualSources.map(source => [source.label, source.entryIndex, source.remote])).toEqual([
            ["Skills", 0, false],
            ["mcp.example.com", 0, true]
        ]);
    });

    it("ShouldRetrieveNoSourcesFromAnEmptySeedOrSwitchedOffValues", () => {
        // given
        const document: AgentDocument = { memory: false, telemetry: false };

        // when
        const actualSources = service.retrieveAllSources(document);

        // then
        expect(actualSources).toEqual([]);
    });

    it("ShouldRetrieveAFolderOfAgentsAsOneAlly", () => {
        // given
        const document: AgentDocument = { agents: "Agents", telemetry: "teller-agent" };

        // when
        const actualSources = service.retrieveAllSources(document);

        // then
        expect(actualSources.map(source => [source.kind, source.label])).toEqual([
            ["agent", "Agents"],
            ["sink", "teller-agent"]
        ]);
    });

    it("ShouldTellWhichSourcesAreReachedOverTheNetwork", () => {
        // given
        const document: AgentDocument = {
            brain: { apiUrl: "http://localhost:11434/v1/", model: "local" },
            gate: { apiUrl: "https://api.example.com/v1/", model: "hosted" },
            knowledge: "Knowledge",
            memory: "https://memory.example.com/agent",
            sessions: { path: "sessions" },
            audit: "audit.jsonl",
            telemetry: true,
            logTo: "https://logs.example.com/ingest"
        };

        // when
        const actualSources = service.retrieveAllSources(document);

        // then
        expect(actualSources.map(source => [source.ownerKey, source.remote])).toEqual([
            ["brain", false],
            ["gate", true],
            ["knowledge", false],
            ["memory", true],
            ["sessions", false],
            ["audit", false],
            ["telemetry", true],
            ["logTo", true]
        ]);
    });
});

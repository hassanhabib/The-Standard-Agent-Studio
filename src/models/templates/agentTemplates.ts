// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { AgentDocument } from "../documents/agentDocument";

const brain = { apiUrl: "https://api.peerllm.com/v1/", model: "LLooMA2.0" };

// The README's one agent at three sizes: every size is the one before it with more added.
export const agentTemplates: { name: string; description: string; document: AgentDocument }[] = [
    {
        name: "Simple",
        description: "A brain. That is a working agent.",
        document: { brain }
    },
    {
        name: "Medium",
        description: "A persona, a conscience on the way in and out, and a memory.",
        document: {
            brain,
            skills: "Skills",
            gate: brain,
            judge: brain,
            memory: "memory.txt"
        }
    },
    {
        name: "Enterprise",
        description: "The same agent with more power: a perimeter, approvals, run-once effects and an audit trail.",
        document: {
            name: "teller-agent",
            brain,
            skills: "Skills",
            gate: brain,
            judge: brain,
            memory: "memory.txt",
            constitution: "Constitution/ethics.md",
            redact: true,
            logTo: { path: "log.txt", verbosity: "Full" },
            audit: "audit.jsonl",
            telemetry: "teller-agent",
            permissions: "Ask",
            requireApproval: ["wire_transfer"],
            effectLedger: "ledger",
            screenToolOutput: true,
            sessions: "sessions",
            budget: { maxCostUsd: 0.25, costPerThousandTokens: 0.002 },
            resilience: 3,
            compensateOnFailure: true
        }
    },
    {
        name: "Fleet",
        description: "The enterprise agent at the head of a fleet: two hundred members, each its own agent, and the servers they act through.",
        document: {
            name: "fleet-commander",
            brain,
            skills: ["Skills", "Shared/Skills"],
            knowledge: { path: "Knowledge", maxResults: 5 },
            memory: "memory.txt",
            sessions: "sessions",
            gate: brain,
            judge: { apiUrl: "https://api.peerllm.com/v1/", model: "LLooMA-Judge" },
            redact: true,
            audit: "audit.jsonl",
            telemetry: "fleet-commander",
            logTo: { path: "log.txt", verbosity: "Natures" },
            allowTools: ["search", "lookup_account", "wire_transfer"],
            permissions: "Ask",
            requireApproval: ["wire_transfer"],
            budget: { maxCostUsd: 5, costPerThousandTokens: 0.002 },
            maxTurns: 12,
            mcp: [
                "https://mcp.github.example/",
                "https://mcp.tickets.example/",
                "https://mcp.ledger.example/",
                { endpointUrl: "https://mcp.files.example/mcp" },
                { command: "npx", arguments: ["@acme/search-mcp"] }
            ],
            agents: Array.from({ length: 200 }, (_, index) => ({
                name: `${["billing", "support", "fraud", "onboarding", "research", "ops", "audit", "sales"][index % 8]}-${String(Math.floor(index / 8) + 1).padStart(2, "0")}`,
                brain
            }))
        }
    }
];

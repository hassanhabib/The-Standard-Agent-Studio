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
    }
];

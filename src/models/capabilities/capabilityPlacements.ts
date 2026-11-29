// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { CapabilityPlacement } from "./capability";
import type { Nature, Region } from "./nature";

// Every key of the agent document, placed once in the anatomy. The capability service refuses
// to describe an anatomy when this list and the emitted schema disagree, so a key the
// framework adds can never be silently missing from the builder.
export const capabilityPlacements: CapabilityPlacement[] = [
    { key: "name", title: "Name", nature: "Identity", region: "Identity", csharpVerb: "Identity", pythonVerb: "identity" },
    { key: "description", title: "Description", nature: "Identity", region: "Identity", csharpVerb: "Identity", pythonVerb: "identity" },

    { key: "skills", title: "Skills", nature: "Data", region: "Retrieval", csharpVerb: "Skills", pythonVerb: "skills", externalVerb: "UseSkills", customVerb: "OnSkills" },
    { key: "knowledge", title: "Knowledge", nature: "Data", region: "Retrieval", csharpVerb: "Knowledge", pythonVerb: "knowledge", externalVerb: "UseKnowledge", customVerb: "OnKnowledge" },
    { key: "citeKnowledge", title: "Cite knowledge", nature: "Data", region: "Retrieval", companionOf: "knowledge", csharpVerb: "CiteKnowledge", pythonVerb: "cite_knowledge" },
    { key: "memory", title: "Memory", nature: "Data", region: "Recollection", csharpVerb: "Memory", pythonVerb: "memory", externalVerb: "UseMemory", customVerb: "OnMemory" },
    { key: "sessions", title: "Sessions", nature: "Data", region: "Recollection", csharpVerb: "Sessions", pythonVerb: "sessions", externalVerb: "UseSessions", customVerb: "OnSessions" },

    { key: "brain", title: "Brain", nature: "Decision", region: "Inference", csharpVerb: "Brain", pythonVerb: "brain", externalVerb: "UseGenerator", customVerb: "OnBrain" },
    { key: "nativeBrain", title: "Native brain", nature: "Decision", region: "Inference", csharpVerb: "NativeBrain", pythonVerb: "native_brain", externalVerb: "UseNativeBrain", customVerb: "OnNativeBrain" },
    { key: "nativeBrainAnthropic", title: "Native brain (Anthropic)", nature: "Decision", region: "Inference", csharpVerb: "NativeBrainAnthropic", pythonVerb: "native_brain_anthropic" },
    { key: "usage", title: "Usage", nature: "Decision", region: "Inference", csharpVerb: "Usage", pythonVerb: "usage", externalVerb: "UseUsage", customVerb: "OnUsage" },
    { key: "gate", title: "Gate", nature: "Decision", region: "Guardian", csharpVerb: "Gate", pythonVerb: "gate", externalVerb: "UseGate", customVerb: "OnGate" },
    { key: "ruleGate", title: "Rule gate", nature: "Decision", region: "Guardian", csharpVerb: "RuleGate", pythonVerb: "rule_gate" },
    { key: "judge", title: "Judge", nature: "Decision", region: "Guardian", csharpVerb: "Judge", pythonVerb: "judge", externalVerb: "UseJudge", customVerb: "OnJudge" },
    { key: "ruleJudge", title: "Rule judge", nature: "Decision", region: "Guardian", csharpVerb: "RuleJudge", pythonVerb: "rule_judge" },
    { key: "contract", title: "Contract", nature: "Decision", region: "Guardian", csharpVerb: "Contract", pythonVerb: "contract", externalVerb: "UseContract", customVerb: "OnContract" },
    { key: "constitution", title: "Constitution", nature: "Decision", region: "Guardian", csharpVerb: "Constitution", pythonVerb: "constitution" },
    { key: "consumption", title: "Consumption", nature: "Decision", region: "Guardian", csharpVerb: "Consumption", pythonVerb: "consumption" },
    { key: "screenToolOutput", title: "Screen tool output", nature: "Decision", region: "Guardian", csharpVerb: "ScreenToolOutput", pythonVerb: "screen_tool_output" },

    { key: "allowTools", title: "Allowed tools", nature: "Direction", region: "Perimeter", csharpVerb: "AllowTools", pythonVerb: "allow_tools" },
    { key: "permissions", title: "Permissions", nature: "Direction", region: "Perimeter", csharpVerb: "Permissions", pythonVerb: "permissions", externalVerb: "UsePolicy", customVerb: "OnPolicy" },
    { key: "risk", title: "Risk", nature: "Direction", region: "Perimeter", csharpVerb: "Risk", pythonVerb: "risk" },
    { key: "requireApproval", title: "Require approval", nature: "Direction", region: "Perimeter", csharpVerb: "RequireApproval", pythonVerb: "require_approval", externalVerb: "UseApprovals", customVerb: "OnApproval" },
    { key: "mcp", title: "MCP servers", nature: "Direction", region: "Execution", csharpVerb: "Mcp", pythonVerb: "mcp", externalVerb: "UseMcp" },
    { key: "agents", title: "Agents", nature: "Direction", region: "Execution", csharpVerb: "Agents", pythonVerb: "agents", externalVerb: "UseAgents", customVerb: "OnAgents" },
    { key: "effectLedger", title: "Effect ledger", nature: "Direction", region: "Execution", csharpVerb: "EffectLedger", pythonVerb: "effect_ledger", externalVerb: "UseEffectLedger", customVerb: "OnEffectLedger" },
    { key: "effectLeaseSeconds", title: "Effect lease", nature: "Direction", region: "Execution", companionOf: "effectLedger", csharpVerb: "EffectLease", pythonVerb: "effect_lease" },
    { key: "identicalCallLimit", title: "Identical call limit", nature: "Direction", region: "Execution", companionOf: "effectLedger", csharpVerb: "IdenticalCallLimit", pythonVerb: "identical_call_limit" },
    { key: "compensateOnFailure", title: "Compensate on failure", nature: "Direction", region: "Execution", csharpVerb: "CompensateOnFailure", pythonVerb: "compensate_on_failure" },

    { key: "maxTurns", title: "Max turns", nature: "Loop", region: "Bounds", csharpVerb: "MaxTurns", pythonVerb: "max_turns" },
    { key: "budget", title: "Budget", nature: "Loop", region: "Bounds", csharpVerb: "Budget", pythonVerb: "budget" },
    { key: "resilience", title: "Resilience", nature: "Loop", region: "Bounds", csharpVerb: "Resilience", pythonVerb: "resilience", externalVerb: "UseResilience" },

    { key: "redact", title: "Redaction", nature: "Boundary", region: "Edges", csharpVerb: "Redact", pythonVerb: "redact", externalVerb: "UseRedaction", customVerb: "OnRedaction" },
    { key: "logTo", title: "Trace log", nature: "Boundary", region: "Edges", csharpVerb: "LogTo", pythonVerb: "log_to", externalVerb: "UseLogging" },
    { key: "audit", title: "Audit", nature: "Boundary", region: "Edges", csharpVerb: "Audit", pythonVerb: "audit", externalVerb: "UseAudit", customVerb: "OnAudit" },
    { key: "auditPayloads", title: "Audit payloads", nature: "Boundary", region: "Edges", companionOf: "audit", csharpVerb: "AuditPayloads", pythonVerb: "audit_payloads" },
    { key: "telemetry", title: "Telemetry", nature: "Boundary", region: "Edges", csharpVerb: "Telemetry", pythonVerb: "telemetry", externalVerb: "UseTelemetry", customVerb: "OnTelemetry" }
];

// The anatomy's frame: natures in loop order, each split into the regions The Standard names.
export const anatomyLayout: { nature: Nature; step: string; regions: Region[] }[] = [
    { nature: "Data", step: "Recall", regions: ["Retrieval", "Recollection"] },
    { nature: "Decision", step: "Think", regions: ["Inference", "Guardian"] },
    { nature: "Direction", step: "Act", regions: ["Perimeter", "Execution"] }
];

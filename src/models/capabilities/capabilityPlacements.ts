// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { CapabilityPlacement } from "./capability";

// Every key of the agent document, placed once on the map: its building, its nature (the
// sector) and its ring (maturity: Core 1, Reliable 2, Enterprise and Critical 3, the brain at
// the centre). A key the schema gains before this table does is placed on the frontier.
export const capabilityPlacements: CapabilityPlacement[] = [
    { key: "name", title: "Name", companionOf: "brain", building: "Orchestration HQ", nature: "Identity", ring: 0, csharpVerb: "Identity", pythonVerb: "identity" },
    { key: "description", title: "Description", companionOf: "brain", building: "Orchestration HQ", nature: "Identity", ring: 0, csharpVerb: "Identity", pythonVerb: "identity" },

    { key: "skills", title: "Skills", building: "Skills Depot", nature: "Data", ring: 1, csharpVerb: "Skills", pythonVerb: "skills", externalVerb: "UseSkills", customVerb: "OnSkills" },
    { key: "knowledge", title: "Knowledge", building: "Knowledge Refinery", nature: "Data", ring: 1, csharpVerb: "Knowledge", pythonVerb: "knowledge", externalVerb: "UseKnowledge", customVerb: "OnKnowledge" },
    { key: "citeKnowledge", title: "Cite knowledge", building: "Knowledge Refinery", nature: "Data", ring: 1, companionOf: "knowledge", csharpVerb: "CiteKnowledge", pythonVerb: "cite_knowledge" },
    { key: "memory", title: "Memory", building: "Memory Silo", nature: "Data", ring: 1, csharpVerb: "Memory", pythonVerb: "memory", externalVerb: "UseMemory", customVerb: "OnMemory" },
    { key: "sessions", title: "Sessions", building: "Session Vault", nature: "Data", ring: 3, csharpVerb: "Sessions", pythonVerb: "sessions", externalVerb: "UseSessions", customVerb: "OnSessions" },

    { key: "brain", title: "Brain", building: "Orchestration HQ", nature: "Identity", ring: 0, csharpVerb: "Brain", pythonVerb: "brain", externalVerb: "UseGenerator", customVerb: "OnBrain" },
    { key: "nativeBrain", title: "Native brain", companionOf: "brain", building: "Orchestration HQ", nature: "Identity", ring: 0, csharpVerb: "NativeBrain", pythonVerb: "native_brain", externalVerb: "UseNativeBrain", customVerb: "OnNativeBrain" },
    { key: "nativeBrainAnthropic", title: "Native brain (Anthropic)", companionOf: "brain", building: "Orchestration HQ", nature: "Identity", ring: 0, csharpVerb: "NativeBrainAnthropic", pythonVerb: "native_brain_anthropic" },
    { key: "usage", title: "Usage", companionOf: "budget", building: "Budget Reactor", nature: "Decision", ring: 3, csharpVerb: "Usage", pythonVerb: "usage", externalVerb: "UseUsage", customVerb: "OnUsage" },
    { key: "gate", title: "Gate", building: "Gate Turret", nature: "Decision", ring: 2, csharpVerb: "Gate", pythonVerb: "gate", externalVerb: "UseGate", customVerb: "OnGate" },
    { key: "ruleGate", title: "Rule gate", building: "Rule Barrier", nature: "Decision", ring: 2, csharpVerb: "RuleGate", pythonVerb: "rule_gate" },
    { key: "judge", title: "Judge", building: "Judge Station", nature: "Decision", ring: 2, csharpVerb: "Judge", pythonVerb: "judge", externalVerb: "UseJudge", customVerb: "OnJudge" },
    { key: "ruleJudge", title: "Rule judge", building: "Rule Pylon", nature: "Decision", ring: 2, csharpVerb: "RuleJudge", pythonVerb: "rule_judge" },
    { key: "contract", title: "Contract", building: "Contract Press", nature: "Decision", ring: 2, csharpVerb: "Contract", pythonVerb: "contract", externalVerb: "UseContract", customVerb: "OnContract" },
    { key: "constitution", title: "Constitution", building: "Constitution Spire", nature: "Decision", ring: 3, csharpVerb: "Constitution", pythonVerb: "constitution" },
    { key: "consumption", title: "Consumption", building: "Consumption Codex", nature: "Decision", ring: 3, csharpVerb: "Consumption", pythonVerb: "consumption" },
    { key: "screenToolOutput", title: "Screen tool output", building: "Screening Arch", nature: "Decision", ring: 2, csharpVerb: "ScreenToolOutput", pythonVerb: "screen_tool_output" },

    { key: "allowTools", title: "Allowed tools", building: "Perimeter Wall", nature: "Direction", ring: 1, csharpVerb: "AllowTools", pythonVerb: "allow_tools" },
    { key: "permissions", title: "Permissions", building: "Command Post", nature: "Direction", ring: 2, csharpVerb: "Permissions", pythonVerb: "permissions", externalVerb: "UsePolicy", customVerb: "OnPolicy" },
    { key: "risk", title: "Risk", building: "Hazard Depot", nature: "Direction", ring: 2, csharpVerb: "Risk", pythonVerb: "risk" },
    { key: "requireApproval", title: "Require approval", building: "Approval Bunker", nature: "Direction", ring: 3, csharpVerb: "RequireApproval", pythonVerb: "require_approval", externalVerb: "UseApprovals", customVerb: "OnApproval" },
    { key: "mcp", title: "MCP servers", building: "MCP Outpost", nature: "Direction", ring: 3, csharpVerb: "Mcp", pythonVerb: "mcp", externalVerb: "UseMcp" },
    { key: "agents", title: "Agents", building: "Sub-Agent Base", nature: "Direction", ring: 3, csharpVerb: "Agents", pythonVerb: "agents", externalVerb: "UseAgents", customVerb: "OnAgents" },
    { key: "effectLedger", title: "Effect ledger", building: "Effect Ledger Vault", nature: "Direction", ring: 3, csharpVerb: "EffectLedger", pythonVerb: "effect_ledger", externalVerb: "UseEffectLedger", customVerb: "OnEffectLedger" },
    { key: "effectLeaseSeconds", title: "Effect lease", building: "Effect Ledger Vault", nature: "Direction", ring: 3, companionOf: "effectLedger", csharpVerb: "EffectLease", pythonVerb: "effect_lease" },
    { key: "identicalCallLimit", title: "Identical call limit", building: "Effect Ledger Vault", nature: "Direction", ring: 3, companionOf: "effectLedger", csharpVerb: "IdenticalCallLimit", pythonVerb: "identical_call_limit" },
    { key: "compensateOnFailure", title: "Compensate on failure", building: "Recovery Yard", nature: "Direction", ring: 3, csharpVerb: "CompensateOnFailure", pythonVerb: "compensate_on_failure" },

    { key: "maxTurns", title: "Max turns", building: "Turn Clock", nature: "Decision", ring: 1, csharpVerb: "MaxTurns", pythonVerb: "max_turns" },
    { key: "budget", title: "Budget", building: "Budget Reactor", nature: "Decision", ring: 3, csharpVerb: "Budget", pythonVerb: "budget" },
    { key: "resilience", title: "Resilience", building: "Backup Generator", nature: "Decision", ring: 2, csharpVerb: "Resilience", pythonVerb: "resilience", externalVerb: "UseResilience" },

    { key: "redact", title: "Redaction", building: "PII Gap Generator", nature: "Decision", ring: 3, csharpVerb: "Redact", pythonVerb: "redact", externalVerb: "UseRedaction", customVerb: "OnRedaction" },
    { key: "logTo", title: "Trace log", building: "Trace Beacon", nature: "Decision", ring: 2, csharpVerb: "LogTo", pythonVerb: "log_to", externalVerb: "UseLogging" },
    { key: "audit", title: "Audit", building: "Audit Archive", nature: "Decision", ring: 3, csharpVerb: "Audit", pythonVerb: "audit", externalVerb: "UseAudit", customVerb: "OnAudit" },
    { key: "auditPayloads", title: "Audit payloads", building: "Audit Archive", nature: "Decision", ring: 3, companionOf: "audit", csharpVerb: "AuditPayloads", pythonVerb: "audit_payloads" },
    { key: "telemetry", title: "Telemetry", building: "Telemetry Radar", nature: "Decision", ring: 3, csharpVerb: "Telemetry", pythonVerb: "telemetry", externalVerb: "UseTelemetry", customVerb: "OnTelemetry" }
];

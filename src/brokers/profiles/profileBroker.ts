// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { ProfileRequirement } from "../../models/readiness/profileRequirement";

export interface IProfileBroker {
    selectAllProfileRequirements(): ProfileRequirement[];
}

// What each readiness profile (README "Conformance", SPEC.md section 8) asks of an agent's
// configuration. Each requirement is satisfied by any one of its keys. This is a hint drawn
// from configuration only: the conformance runner is the authority that certifies a profile.
export class ProfileBroker implements IProfileBroker {
    public selectAllProfileRequirements(): ProfileRequirement[] {
        return [
            { profile: "Core", label: "A brain", anyOf: ["brain", "nativeBrain", "nativeBrainAnthropic"] },
            { profile: "Reliable", label: "A guardian that screens the request", anyOf: ["gate", "ruleGate"] },
            { profile: "Reliable", label: "A guardian that reviews the answer", anyOf: ["judge", "ruleJudge"] },
            { profile: "Reliable", label: "A durable decision log", anyOf: ["audit"] },
            { profile: "Enterprise", label: "A perimeter", anyOf: ["allowTools", "permissions"] },
            { profile: "Enterprise", label: "Approval before irreversible acts", anyOf: ["requireApproval"] },
            { profile: "Enterprise", label: "Run-once effects", anyOf: ["effectLedger"] },
            { profile: "Enterprise", label: "A budget", anyOf: ["budget"] },
            { profile: "Critical", label: "Conversation that survives the process", anyOf: ["sessions"] },
            { profile: "Critical", label: "Compensation", anyOf: ["compensateOnFailure"] },
            { profile: "Critical", label: "Tool output screened as untrusted", anyOf: ["screenToolOutput"] }
        ];
    }
}

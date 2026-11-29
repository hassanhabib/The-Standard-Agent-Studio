// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { IProfileBroker } from "../../../brokers/profiles/profileBroker";
import type { AgentDocument } from "../../../models/documents/agentDocument";
import { profileOrder } from "../../../models/readiness/profileRequirement";
import type { ProfileReadiness, Readiness } from "../../../models/readiness/readiness";

export interface IReadinessService {
    retrieveReadiness(document: AgentDocument): Readiness;
}

export class ReadinessService implements IReadinessService {
    constructor(private readonly profileBroker: IProfileBroker) { }

    public retrieveReadiness(document: AgentDocument): Readiness {
        const requirements = this.profileBroker.selectAllProfileRequirements();
        let beneathReached = true;

        const profiles: ProfileReadiness[] = profileOrder.map(profile => {
            const missing = requirements
                .filter(requirement => requirement.profile === profile)
                .filter(requirement => !requirement.anyOf.some(key => isOn(document[key])))
                .map(({ label, anyOf }) => ({ label, anyOf }));

            beneathReached = beneathReached && missing.length === 0;

            return { profile, reached: beneathReached, missing };
        });

        const highest = [...profiles].reverse().find(profile => profile.reached)?.profile;

        return highest ? { highest, profiles } : { profiles };
    }
}

// A key that is present but empty, false or null configures nothing, so it meets nothing.
function isOn(value: unknown): boolean {
    if (value === undefined || value === null || value === false || value === "") {
        return false;
    }

    return !(Array.isArray(value) && value.length === 0);
}

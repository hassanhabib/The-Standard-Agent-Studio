// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { ProfileName } from "./profileRequirement";

export interface ProfileReadiness {
    profile: ProfileName;
    reached: boolean;
    missing: { label: string; anyOf: string[] }[];
}

// Each profile builds on the one before it, so a profile is reached only when it and every
// profile beneath it have nothing missing.
export interface Readiness {
    profiles: ProfileReadiness[];
    highest?: ProfileName;
}

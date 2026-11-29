// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
export type ProfileName = "Core" | "Reliable" | "Enterprise" | "Critical";

export const profileOrder: ProfileName[] = ["Core", "Reliable", "Enterprise", "Critical"];

export interface ProfileRequirement {
    profile: ProfileName;
    label: string;
    anyOf: string[];
}

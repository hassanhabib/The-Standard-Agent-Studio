// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Readiness } from "../../models/readiness/readiness";

// Which conformance profiles the configuration reaches. A hint only: the conformance runner
// (dotnet run --project Standard.Agents.Conformance) is what certifies a profile.
export function ReadinessBar({ readiness }: { readiness: Readiness }) {
    return (
        <div className="readiness" aria-label="Readiness">
            {readiness.profiles.map(profile => (
                <span
                    key={profile.profile}
                    className={profile.reached ? "profile reached" : "profile"}
                    title={profile.missing.length
                        ? "Missing: " + profile.missing.map(each => `${each.label} (${each.anyOf.join(" or ")})`).join("; ")
                        : profile.reached ? "Configured for this profile" : "Needs the profiles beneath it first"}>
                    {profile.reached ? "✓ " : ""}{profile.profile}
                </span>
            ))}
            <span className="readiness-note">configuration hint, certified by the conformance runner</span>
        </div>
    );
}

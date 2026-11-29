// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { CapabilitySlot } from "../../models/anatomies/anatomy";
import { summarize } from "./valueShapes";

interface SlotProps {
    slot: CapabilitySlot;
    selected: boolean;
    onSelect: (key: string) => void;
    onAdd: (key: string) => void;
}

// A filled slot is a capability the agent has; a ghosted slot is one it could opt into.
export function Slot({ slot, selected, onSelect, onAdd }: SlotProps) {
    const { capability, present, value, issues, companions } = slot;
    const companionIssues = companions.flatMap(companion => companion.issues);
    const issueCount = issues.length + companionIssues.length;

    if (!present) {
        return (
            <button
                type="button"
                className="slot ghost"
                title={capability.description}
                onClick={() => onAdd(capability.key)}>
                <span className="plus" aria-hidden="true">+</span>
                {capability.title}
            </button>
        );
    }

    const presentCompanions = companions.filter(companion => companion.present);

    return (
        <button
            type="button"
            className={["slot", "filled", selected ? "selected" : "", issueCount ? "invalid" : ""].join(" ")}
            title={capability.description}
            aria-pressed={selected}
            onClick={() => onSelect(capability.key)}>
            <span className="slot-title">
                {capability.title}
                {issueCount > 0 && <span className="badge" aria-label={`${issueCount} issues`}>{issueCount}</span>}
            </span>
            <span className="slot-value">{summarize(value)}</span>
            {presentCompanions.length > 0 && (
                <span className="slot-companions">
                    {presentCompanions.map(companion => `${companion.capability.title}: ${summarize(companion.value)}`).join(" · ")}
                </span>
            )}
        </button>
    );
}

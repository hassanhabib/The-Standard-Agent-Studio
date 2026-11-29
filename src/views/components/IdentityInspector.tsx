// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Anatomy } from "../../models/anatomies/anatomy";
import type { JsonValue } from "../../models/documents/agentDocument";

interface IdentityInspectorProps {
    anatomy: Anatomy;
    onChange: (key: string, value: JsonValue | undefined) => void;
}

export function IdentityInspector({ anatomy, onChange }: IdentityInspectorProps) {
    return (
        <div className="inspector nature-identity">
            <header>
                <span className="inspector-nature">Identity</span>
                <h2>The agent</h2>
                <p>Every capability is opt-in. A brain alone is a working agent; delete any capability and it still runs, with that capability absent rather than half-configured.</p>
            </header>
            {anatomy.identity.map(slot => (
                <label key={slot.capability.key} className="field">
                    <code>{slot.capability.key}</code>
                    <span className="hint">{slot.capability.description}</span>
                    <input
                        type="text"
                        value={typeof slot.value === "string" ? slot.value : ""}
                        onChange={event => onChange(slot.capability.key, event.target.value === "" ? undefined : event.target.value)} />
                    {slot.issues.map((issue, index) => <span key={index} className="hint error">{issue.message}</span>)}
                </label>
            ))}
        </div>
    );
}

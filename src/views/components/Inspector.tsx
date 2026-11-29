// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { CapabilitySlot } from "../../models/anatomies/anatomy";
import type { JsonValue } from "../../models/documents/agentDocument";
import { ValueEditor } from "./ValueEditor";
import { defaultFor, shapesOf } from "./valueShapes";

interface InspectorProps {
    slot: CapabilitySlot;
    onChange: (key: string, value: JsonValue | undefined) => void;
    onOpenAgent: (index: number) => void;
}

// One capability, edited through its schema, with its companion settings and its issues.
export function Inspector({ slot, onChange, onOpenAgent }: InspectorProps) {
    const { capability } = slot;

    return (
        <div className={`inspector nature-${capability.nature.toLowerCase()}`}>
            <header>
                <span className="inspector-nature">{capability.nature} · {capability.region}</span>
                <h2>{capability.title}</h2>
                <p>{capability.description}</p>
                <p className="verbs">
                    <code>.{capability.csharpVerb}(…)</code> <code>.{capability.pythonVerb}(…)</code> <code>"{capability.key}"</code>
                </p>
            </header>

            {slot.present
                ? (
                    <ValueEditor
                        key={capability.key}
                        schema={capability.schema}
                        value={slot.value as JsonValue}
                        example={capability.example}
                        label={capability.title}
                        onChange={value => onChange(capability.key, value)}
                        onOpenAgent={capability.key === "agents" ? onOpenAgent : undefined} />
                )
                : (
                    <button type="button" onClick={() => onChange(capability.key, defaultFor(shapesOf(capability.schema)[0], capability.example))}>
                        Add {capability.title}
                    </button>
                )}

            {slot.issues.length > 0 && (
                <ul className="issues" aria-label="Issues">
                    {slot.issues.map((issue, index) => <li key={index}><code>{issue.path}</code> {issue.message}</li>)}
                </ul>
            )}

            {capability.codeOnlyWays && (
                <p className="hint">
                    This is the Local way. The External way (<code>.Use{capability.csharpVerb}(…)</code>, a provider package) and the Custom way (<code>.On{capability.csharpVerb}(…)</code>, your own code) are code, so they go in the exported C# or Python.
                </p>
            )}

            {slot.companions.length > 0 && (
                <div className="companions">
                    <h3>With it</h3>
                    {slot.companions.map(companion => (
                        <div key={companion.capability.key} className="companion">
                            <label>
                                <input
                                    type="checkbox"
                                    checked={companion.present}
                                    onChange={event => onChange(
                                        companion.capability.key,
                                        event.target.checked
                                            ? defaultFor(shapesOf(companion.capability.schema)[0], companion.capability.example)
                                            : undefined)} />
                                {companion.capability.title}
                            </label>
                            <p className="hint">{companion.capability.description}</p>
                            {companion.present && (
                                <ValueEditor
                                    key={companion.capability.key}
                                    schema={companion.capability.schema}
                                    value={companion.value as JsonValue}
                                    example={companion.capability.example}
                                    label={companion.capability.title}
                                    onChange={value => onChange(companion.capability.key, value)} />
                            )}
                            {companion.issues.map((issue, index) => <p key={index} className="hint error">{issue.message}</p>)}
                        </div>
                    ))}
                </div>
            )}

            {slot.present && capability.nature !== "Identity" && (
                <button type="button" className="danger" onClick={() => {
                    onChange(capability.key, undefined);
                    slot.companions.forEach(companion => onChange(companion.capability.key, undefined));
                }}>
                    Remove {capability.title}
                </button>
            )}
        </div>
    );
}

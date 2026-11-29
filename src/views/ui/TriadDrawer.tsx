// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useState } from "react";
import type { JsonValue } from "../../models/documents/agentDocument";
import type { Building } from "../../models/studios/studioMap";
import { ValueEditor } from "../components/ValueEditor";
import { defaultFor, shapesOf } from "../components/valueShapes";

interface TriadDrawerProps {
    building: Building;
    onChange: (key: string, value: JsonValue | undefined) => void;
    onOpenAgent: (index: number) => void;
    onClose: () => void;
}

type Way = "Local" | "External" | "Custom";

const ringNames = ["HQ", "Core", "Reliable", "Enterprise · Critical"];

function snake(verb: string): string {
    return verb.replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase();
}

// Every capability opens the same three doors: Local is data and lives in agent.json; External
// (a provider package) and Custom (your own code) are code, so the drawer shows the line to chain.
export function TriadDrawer({ building, onChange, onOpenAgent, onClose }: TriadDrawerProps) {
    const [way, setWay] = useState<Way>("Local");
    const { capability } = building;
    const ways: Way[] = ["Local", "External", "Custom"];

    return (
        <aside className={`drawer nature-${capability.nature.toLowerCase()}`} aria-label={`${capability.building} configuration`}>
            <header>
                <button type="button" className="close" aria-label="Close" onClick={onClose}>×</button>
                {building.present && capability.key !== "brain" && (
                    <button type="button" className="demolish" title="Demolish (Delete)" onClick={() => {
                        onChange(capability.key, undefined);
                        building.companions.forEach(companion => onChange(companion.capability.key, undefined));
                        onClose();
                    }}>Demolish</button>
                )}
                <span className="drawer-kicker">{capability.nature === "Identity" ? "Centre" : capability.nature} · {ringNames[capability.ring]} ring</span>
                <h2>{capability.building}</h2>
                <p>{capability.description}</p>
                {capability.inferred && (
                    <p className="frontier-note">This key is newer than this Studio. It was placed by what its description says, and edited through its schema like every other.</p>
                )}
                <p className="verbs"><code>"{capability.key}"</code> <code>.{capability.csharpVerb ?? capability.key}(…)</code></p>
            </header>

            <div className="triad" role="tablist" aria-label="Way">
                {ways.map(each => (
                    <button key={each} type="button" role="tab" aria-selected={way === each} className={way === each ? "on" : ""} onClick={() => setWay(each)}>{each}</button>
                ))}
            </div>

            {way === "Local" && (
                <div className="way">
                    {building.present
                        ? (
                            <ValueEditor
                                key={capability.key}
                                schema={capability.schema}
                                value={building.value as JsonValue}
                                example={capability.example}
                                label={capability.title}
                                onChange={value => onChange(capability.key, value)}
                                onOpenAgent={capability.key === "agents" ? onOpenAgent : undefined} />
                        )
                        : (
                            <button type="button" className="primary" onClick={() => onChange(capability.key, defaultFor(shapesOf(capability.schema)[0], capability.example))}>
                                Build {capability.building}
                            </button>
                        )}

                    {building.issues.length > 0 && (
                        <ul className="issues">{building.issues.map((issue, index) => <li key={index}><code>{issue.path}</code> {issue.message}</li>)}</ul>
                    )}

                    {building.companions.length > 0 && (
                        <div className="companions">
                            {building.companions.map(companion => (
                                <div key={companion.capability.key} className="companion">
                                    <label>
                                        <input
                                            type="checkbox"
                                            checked={companion.present}
                                            onChange={event => onChange(companion.capability.key, event.target.checked
                                                ? defaultFor(shapesOf(companion.capability.schema)[0], companion.capability.example)
                                                : undefined)} />
                                        {companion.capability.title} <code>{companion.capability.key}</code>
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

                    {building.present && (
                        <button type="button" className="danger" onClick={() => {
                            onChange(capability.key, undefined);
                            building.companions.forEach(companion => onChange(companion.capability.key, undefined));
                        }}>
                            {capability.key === "brain" ? "Return to the empty seed" : `Demolish ${capability.building}`}
                        </button>
                    )}
                </div>
            )}

            {way !== "Local" && (
                <div className="way">
                    {(way === "External" ? capability.externalVerb : capability.customVerb)
                        ? (
                            <>
                                <p className="hint">
                                    {way === "External"
                                        ? "A provider package supplies this capability: a database, a registry, a service. It is code, so it chains onto the agent after the document."
                                        : "Your own code supplies this capability, inline. It is code, so it chains onto the agent after the document."}
                                </p>
                                <pre className="code">{`// C#
var agent = StandardAgent.FromJson(document)
    .${way === "External" ? `${capability.externalVerb}(new YourProvider(...))` : `${capability.customVerb}(async input => /* your code */)`};

# Python
agent = StandardAgent.from_json(document).${snake(way === "External" ? capability.externalVerb! : capability.customVerb!)}(${way === "External" ? "YourProvider(...)" : "your_function"})`}</pre>
                            </>
                        )
                        : <p className="hint">{capability.building} has no {way} way: it is configured as data only.</p>}
                </div>
            )}
        </aside>
    );
}

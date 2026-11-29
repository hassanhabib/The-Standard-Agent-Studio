// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useState } from "react";
import type { Nature } from "../../models/capabilities/nature";
import type { Building, StudioMap } from "../../models/studios/studioMap";

interface BuildSidebarProps {
    map: StudioMap;
    placingKey: string | null;
    onChoose: (key: string) => void;
    onDragging: (key: string | null) => void;
}

const sections: { nature: Exclude<Nature, "Identity">; label: string }[] = [
    { nature: "Data", label: "Data (Recall)" },
    { nature: "Decision", label: "Decision (Think)" },
    { nature: "Direction", label: "Direction (Act)" }
];

const ringNames = ["HQ", "Core", "Reliable", "Enterprise"];

// The build menu: every building the agent does not have yet, by nature. Choose one to light
// its slot on the map, or drag it onto the map.
export function BuildSidebar({ map, placingKey, onChoose, onDragging }: BuildSidebarProps) {
    const [open, setOpen] = useState<Record<string, boolean>>({ Data: true, Decision: true, Direction: true });
    const unbuilt = (nature: Nature) => map.buildings.filter(building => building.capability.nature === nature && !building.present);

    return (
        <aside className="build" aria-label="Build panel">
            <h2>BUILD PANEL</h2>
            {!map.hq.present && (
                <button type="button" draggable className={"build-item hq" + (placingKey === "brain" ? " placing" : "")} onClick={() => onChoose("brain")}
                    onDragStart={event => { event.dataTransfer.setData("text/x-capability", "brain"); onDragging("brain"); }}
                    onDragEnd={() => onDragging(null)}>
                    <span className="build-title">Ignite the HQ</span>
                    <span className="build-meta">Give the seed a brain. Every agent starts here.</span>
                </button>
            )}
            {sections.map(section => {
                const items = unbuilt(section.nature);

                return (
                    <section key={section.nature} className={`build-group ${section.nature.toLowerCase()}`}>
                        <button type="button" className="build-head" aria-expanded={open[section.nature]}
                            onClick={() => setOpen({ ...open, [section.nature]: !open[section.nature] })}>
                            {section.label} <span>{items.length}</span>
                        </button>
                        {open[section.nature] && items.map((building: Building) => (
                            <button
                                key={building.capability.key}
                                type="button"
                                draggable
                                className={"build-item" + (placingKey === building.capability.key ? " placing" : "") + (building.capability.inferred ? " frontier" : "")}
                                title={building.capability.description}
                                onDragStart={event => { event.dataTransfer.setData("text/x-capability", building.capability.key); event.dataTransfer.effectAllowed = "copy"; onDragging(building.capability.key); }}
                                onDragEnd={() => onDragging(null)}
                                onClick={() => onChoose(building.capability.key)}>
                                <span className="build-title">{building.capability.building}{building.capability.building !== building.capability.title ? ` · ${building.capability.title}` : ""}</span>
                                <span className="build-meta">{ringNames[building.capability.ring]} ring · <code>{building.capability.key}</code></span>
                            </button>
                        ))}
                    </section>
                );
            })}
        </aside>
    );
}

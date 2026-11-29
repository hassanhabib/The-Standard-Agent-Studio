// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useState } from "react";
import type { Anatomy } from "../../models/anatomies/anatomy";
import type { Nature } from "../../models/capabilities/nature";
import { allSlots } from "./AnatomyCanvas";

interface PaletteProps {
    anatomy: Anatomy;
    onAdd: (key: string) => void;
    onDragKey: (key: string | null) => void;
}

const natureOrder: Nature[] = ["Data", "Decision", "Direction", "Loop", "Boundary"];

// Every capability the agent does not have yet, to drag onto the anatomy (or click).
export function Palette({ anatomy, onAdd, onDragKey }: PaletteProps) {
    const [filter, setFilter] = useState("");
    const absent = allSlots(anatomy)
        .filter(slot => !slot.present && !slot.capability.companionOf && slot.capability.nature !== "Identity")
        .filter(slot => (slot.capability.title + slot.capability.key + slot.capability.description)
            .toLowerCase().includes(filter.toLowerCase()));

    return (
        <aside className="palette" aria-label="Capabilities">
            <h2>Capabilities</h2>
            <input type="search" placeholder="Filter" aria-label="Filter capabilities" value={filter} onChange={event => setFilter(event.target.value)} />
            {natureOrder.map(nature => {
                const slots = absent.filter(slot => slot.capability.nature === nature);

                return slots.length === 0 ? null : (
                    <div key={nature} className={`palette-group group-${nature.toLowerCase()}`}>
                        <h3>{nature}</h3>
                        {slots.map(({ capability }) => (
                            <button
                                key={capability.key}
                                type="button"
                                draggable
                                className="chip"
                                title={capability.description}
                                onDragStart={event => {
                                    event.dataTransfer.setData("text/x-capability", capability.key);
                                    event.dataTransfer.effectAllowed = "copy";
                                    onDragKey(capability.key);
                                }}
                                onDragEnd={() => onDragKey(null)}
                                onClick={() => onAdd(capability.key)}>
                                <span className="chip-title">{capability.title}</span>
                                <span className="chip-description">{capability.description}</span>
                            </button>
                        ))}
                    </div>
                );
            })}
            {absent.length === 0 && <p className="hint">Every capability is in this agent.</p>}
        </aside>
    );
}

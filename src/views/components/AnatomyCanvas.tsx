// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useState, type DragEvent } from "react";
import type { Anatomy, CapabilitySlot } from "../../models/anatomies/anatomy";
import type { Nature, Region } from "../../models/capabilities/nature";
import { Slot } from "./Slot";
import { summarize } from "./valueShapes";

interface AnatomyCanvasProps {
    anatomy: Anatomy;
    selectedKey: string | null;
    draggingKey: string | null;
    onSelect: (key: string) => void;
    onAdd: (key: string) => void;
}

const regionNotes: Record<Region, string> = {
    Identity: "",
    Retrieval: "what was authored and ranked",
    Recollection: "what accumulated",
    Inference: "asks the model and reads its answer",
    Guardian: "the conscience on either side of it",
    Perimeter: "may this happen",
    Execution: "does it",
    Bounds: "",
    Edges: ""
};

// The agent drawn as its shape: Data, Decision and Direction turning in one loop, each nature
// in its two regions, the loop's bounds above them and the boundary around everything.
export function AnatomyCanvas({ anatomy, selectedKey, draggingKey, onSelect, onAdd }: AnatomyCanvasProps) {
    const [over, setOver] = useState(false);
    const all = allSlots(anatomy);
    const dragging = all.find(slot => slot.capability.key === draggingKey)?.capability;
    const name = anatomy.identity.find(slot => slot.capability.key === "name");
    const description = anatomy.identity.find(slot => slot.capability.key === "description");

    const slotProps = { onSelect, onAdd };
    const renderSlots = (slots: CapabilitySlot[]) => slots.map(slot => (
        <Slot key={slot.capability.key} slot={slot} selected={slot.capability.key === selectedKey} {...slotProps} />
    ));

    const targetClass = (nature: Nature, region?: Region) =>
        dragging && dragging.nature === nature && (!region || dragging.region === region) ? " target" : "";

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        setOver(false);
        const key = event.dataTransfer.getData("text/x-capability");

        if (key) {
            onAdd(key);
        }
    };

    return (
        <section
            className={"anatomy" + (over ? " over" : "")}
            aria-label="Agent anatomy"
            onDragOver={event => { event.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={onDrop}>
            <div className={"boundary" + targetClass("Boundary")}>
                <div className="boundary-label">Boundary <span>every model call and decision crosses it</span></div>

                <div className="identity">
                    <button
                        type="button"
                        className={"agent-core" + (selectedKey === "name" || selectedKey === "description" ? " selected" : "")}
                        onClick={() => onSelect("name")}>
                        <span className="agent-new">new StandardAgent()</span>
                        <span className="agent-name">{name?.present ? summarize(name.value) : "unnamed agent"}</span>
                        {description?.present && <span className="agent-description">{summarize(description.value)}</span>}
                    </button>
                </div>

                <div className={"loop" + targetClass("Loop")}>
                    <div className="loop-steps" aria-label="The loop">
                        {anatomy.natures.map((nature, index) => (
                            <span key={nature.nature} className={`step ${nature.nature.toLowerCase()}`}>
                                {nature.step}
                                {index < anatomy.natures.length - 1 ? <span className="arrow" aria-hidden="true">→</span> : <span className="arrow" aria-hidden="true">↺</span>}
                            </span>
                        ))}
                    </div>
                    <div className="loop-slots">
                        <span className="region-title">Loop bounds</span>
                        {renderSlots(anatomy.loop)}
                    </div>
                </div>

                <div className="natures">
                    {anatomy.natures.map(nature => (
                        <div key={nature.nature} className={`nature ${nature.nature.toLowerCase()}` + targetClass(nature.nature)}>
                            <h2>
                                {nature.nature}
                                <span className="nature-step">{nature.step}</span>
                            </h2>
                            {nature.regions.map(region => (
                                <div key={region.region} className={"region" + targetClass(nature.nature, region.region)}>
                                    <h3>{region.region} <span>{regionNotes[region.region]}</span></h3>
                                    <div className="slots">{renderSlots(region.slots)}</div>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>

                <div className="boundary-slots">{renderSlots(anatomy.boundary)}</div>
            </div>
        </section>
    );
}

export function allSlots(anatomy: Anatomy): CapabilitySlot[] {
    const top = [
        ...anatomy.identity,
        ...anatomy.natures.flatMap(nature => nature.regions.flatMap(region => region.slots)),
        ...anatomy.loop,
        ...anatomy.boundary
    ];

    return [...top, ...top.flatMap(slot => slot.companions)];
}

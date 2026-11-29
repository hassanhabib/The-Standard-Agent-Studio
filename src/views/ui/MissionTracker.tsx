// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useState } from "react";
import type { Objective } from "../game/missions";

interface MissionTrackerProps {
    objectives: Objective[];
}

// The objectives in the map's corner: the next one is lit with how to do it, the finished
// ones are struck through, and the panel folds away.
export function MissionTracker({ objectives }: MissionTrackerProps) {
    const [open, setOpen] = useState(true);
    const current = objectives.find(objective => !objective.done);
    const done = objectives.filter(objective => objective.done).length;

    return (
        <section className={"missions" + (open ? "" : " folded")} aria-label="Objectives">
            <button type="button" className="missions-head" onClick={() => setOpen(!open)} aria-expanded={open}>
                <span>OBJECTIVES</span>
                <span className="missions-count">{done}/{objectives.length}</span>
            </button>
            {open && (
                <ol>
                    {objectives.map(objective => (
                        <li key={objective.id} className={objective.done ? "done" : objective === current ? "current" : ""}>
                            <span className="check" aria-hidden="true">{objective.done ? "✓" : objective === current ? "▸" : "·"}</span>
                            <span>
                                {objective.title}
                                {objective === current && <small>{objective.hint}</small>}
                            </span>
                        </li>
                    ))}
                </ol>
            )}
            {!current && open && <p className="missions-won">The base is complete. Run it, or build a fleet.</p>}
        </section>
    );
}

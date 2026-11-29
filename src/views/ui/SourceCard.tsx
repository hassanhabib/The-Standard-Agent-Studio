// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { CSSProperties } from "react";
import type { PlacedSource } from "../../models/frontiers/source";

interface SourceCardProps {
    source: PlacedSource;
    building: string;
    onConfigure: () => void;
    onDemolish: (() => void) | null;
    onClose: () => void;
}

const tone: Record<string, string> = { Data: "var(--data)", Decision: "var(--decision)", Direction: "var(--direction)", Identity: "#fff3e0" };

// The unit card for one depot or outpost, the way an RTS shows the selected unit: what it is,
// where it draws from, and the orders it takes.
export function SourceCard({ source, building, onConfigure, onDemolish, onClose }: SourceCardProps) {
    return (
        <section className="source-card" aria-label={`${building}: ${source.label}`} style={{ "--tone": tone[source.nature] } as CSSProperties}>
            <span className="source-card-kicker">
                {building}{source.remote !== undefined && <em className={source.remote ? "remote" : "local"}>{source.remote ? "REMOTE" : "LOCAL"}</em>}
            </span>
            <b title={source.label}>{source.label}</b>
            <div className="source-card-orders">
                <button type="button" onClick={onConfigure}>Configure</button>
                {onDemolish && <button type="button" className="danger" onClick={onDemolish} title="Demolish (Delete)">Demolish</button>}
                <button type="button" className="ghosty" onClick={onClose} aria-label="Deselect">×</button>
            </div>
            <small>Drag it to move it · Delete to demolish</small>
        </section>
    );
}

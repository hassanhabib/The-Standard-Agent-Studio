// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useEffect, useRef, type DragEvent } from "react";
import type { StudioMap } from "../../models/studios/studioMap";
import { RtsRenderer } from "../engine/rtsRenderer";

interface MapViewProps {
    map: StudioMap;
    selectedKey: string | null;
    placingKey: string | null;
    onBuildingTap: (key: string) => void;
    onDropBuilding: (key: string) => void;
}

export function MapView({ map, selectedKey, placingKey, onBuildingTap, onDropBuilding }: MapViewProps) {
    const host = useRef<HTMLDivElement>(null);
    const renderer = useRef<RtsRenderer | null>(null);
    const tap = useRef(onBuildingTap);
    const latest = useRef({ map, selectedKey, placingKey });
    tap.current = onBuildingTap;
    latest.current = { map, selectedKey, placingKey };

    useEffect(() => {
        const created = new RtsRenderer({ onBuildingTap: key => tap.current(key) });
        renderer.current = created;

        created.mount(host.current!).then(() => {
            const { map: current, ...view } = latest.current;
            created.render(current, view);
        });

        return () => created.destroy();
    }, []);

    useEffect(() => {
        renderer.current?.render(map, { selectedKey, placingKey });
    }, [map, selectedKey, placingKey]);

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        const key = event.dataTransfer.getData("text/x-capability");

        if (key) {
            onDropBuilding(key);
        }
    };

    return (
        <div
            ref={host}
            className="map"
            role="application"
            aria-label="Agent map"
            onDragOver={event => event.preventDefault()}
            onDrop={onDrop} />
    );
}

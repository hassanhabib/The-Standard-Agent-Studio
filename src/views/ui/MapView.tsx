// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useEffect, useMemo, useRef, type DragEvent, type MouseEvent } from "react";
import type { Sector } from "../../models/layouts/polarLayout";
import type { StudioMap } from "../../models/studios/studioMap";
import { play } from "../game/sound";
import { RtsRenderer } from "../engine/rtsRenderer";
import type { TrafficStats } from "../engine/traffic";

interface MapViewProps {
    map: StudioMap;
    selectedKey: string | null;
    placingKey: string | null;
    draggingKey: string | null;
    simulate: boolean;
    selectedSource: string | null;
    layout: Record<string, { x: number; y: number }>;
    onSourceTap: (id: string) => void;
    onMove: (place: string, point: { x: number; y: number }) => void;
    onBuildingTap: (key: string) => void;
    onDropBuilding: (key: string) => void;
    onRefusedDrop: (key: string, sector: string) => void;
    onOpenAgent: (index: number) => void;
    onTraffic: (stats: TrafficStats) => void;
}

// The map's frame: the canvas, the minimap in its corner, and the drag from the build panel.
// A building dropped in its own district is built at its slot; anywhere else, it is refused.
// Where the player moved things wins over where the layout put them; the agent is unchanged.
function arrange(map: StudioMap, layout: Record<string, { x: number; y: number }>): StudioMap {
    if (Object.keys(layout).length === 0) {
        return map;
    }

    return {
        ...map,
        buildings: map.buildings.map(building => {
            const moved = layout[`building:${building.capability.key}`];

            return moved ? { ...building, slot: { ...building.slot, ...moved } } : building;
        }),
        sources: map.sources.map(source => ({ ...source, ...layout[`source:${source.id}`] }))
    };
}

export function MapView(props: MapViewProps) {
    const { selectedKey, placingKey, draggingKey, simulate, selectedSource, layout } = props;
    const map = useMemo(() => arrange(props.map, layout), [props.map, layout]);
    const host = useRef<HTMLDivElement>(null);
    const minimap = useRef<HTMLCanvasElement>(null);
    const renderer = useRef<RtsRenderer | null>(null);
    const handlers = useRef(props);
    const latest = useRef({ map, selectedKey, placingKey, selectedSource, simulate });
    const lastSector = useRef<Sector | "Centre">("Centre");
    const snapped = useRef(false);
    handlers.current = props;
    latest.current = { map, selectedKey, placingKey, selectedSource, simulate };

    useEffect(() => {
        const created = new RtsRenderer({
            onBuildingTap: key => handlers.current.onBuildingTap(key),
            onOpenAgent: index => handlers.current.onOpenAgent(index),
            onTraffic: stats => handlers.current.onTraffic(stats),
            onSourceTap: id => handlers.current.onSourceTap(id),
            onMove: (place, point) => handlers.current.onMove(place, point)
        });

        renderer.current = created;

        if (import.meta.env.DEV) {
            // A handle for end-to-end checks in development; production builds leave it out.
            (window as unknown as { studioRenderer?: RtsRenderer }).studioRenderer = created;
        }
        created.attachMinimap(minimap.current);

        created.mount(host.current!).then(() => {
            const { map: current, ...view } = latest.current;
            created.render(current, view);
        });

        return () => created.destroy();
    }, []);

    useEffect(() => {
        renderer.current?.render(map, { selectedKey, placingKey, selectedSource, simulate });
    }, [map, selectedKey, placingKey, selectedSource, simulate]);

    const natureOf = (key: string) =>
        key === "brain" ? "Centre" : map.buildings.find(building => building.capability.key === key)?.capability.nature;

    const fits = (key: string, sector: Sector | "Centre") => {
        const nature = natureOf(key);

        return nature === "Centre" ? sector === "Centre" : nature === sector;
    };

    const onDragOver = (event: DragEvent) => {
        event.preventDefault();

        if (draggingKey) {
            renderer.current?.showGhost(draggingKey, event.clientX, event.clientY, sector => {
                lastSector.current = sector;
                const ok = fits(draggingKey, sector);

                if (ok && !snapped.current) {
                    play("snap");
                }

                snapped.current = ok;

                return ok;
            });
        }
    };

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        const key = event.dataTransfer.getData("text/x-capability") || draggingKey;
        renderer.current?.hideGhost();
        snapped.current = false;

        if (!key) {
            return;
        }

        if (fits(key, lastSector.current)) {
            props.onDropBuilding(key);
        } else {
            props.onRefusedDrop(key, lastSector.current);
        }
    };

    const onMinimap = (event: MouseEvent<HTMLCanvasElement>) => {
        const canvas = minimap.current;

        if (canvas && renderer.current) {
            renderer.current.centreOn(renderer.current.minimapToWorld(canvas, event.nativeEvent.offsetX, event.nativeEvent.offsetY));
        }
    };

    return (
        <>
            <div
                ref={host}
                className="map"
                role="application"
                aria-label="Agent map. Drag to pan, scroll to zoom, arrow keys or W A S D to move, Home to recentre."
                onDragOver={onDragOver}
                onDragLeave={() => { renderer.current?.hideGhost(); snapped.current = false; }}
                onDrop={onDrop} />
            <canvas ref={minimap} className="minimap" width={360} height={220} onMouseDown={onMinimap} aria-label="Minimap" />
        </>
    );
}

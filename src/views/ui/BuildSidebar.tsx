// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { carry } from "../state/carry";
import type { Nature } from "../../models/capabilities/nature";
import type { Building, StudioMap } from "../../models/studios/studioMap";
import { paintedKeys } from "../engine/spriteAtlas";
import { play } from "../game/sound";

interface BuildSidebarProps {
    map: StudioMap;
    placingKey: string | null;
    onChoose: (key: string) => void;
    onSelect: (key: string) => void;
    onDragging: (key: string | null) => void;
}

type District = Exclude<Nature, "Identity">;

const districts: { nature: District; label: string; verb: string; glyph: string }[] = [
    { nature: "Data", label: "Data", verb: "Recall", glyph: "M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Zm0 2.3 5.6 3.2L12 11.7 6.4 8.5 12 5.3Z" },
    { nature: "Decision", label: "Decision", verb: "Think", glyph: "M12 2 3 6v6c0 5 3.8 9.3 9 10 5.2-.7 9-5 9-10V6l-9-4Zm-1 14-4-4 1.4-1.4L11 13.2l5.6-5.6L18 9l-7 7Z" },
    { nature: "Direction", label: "Direction", verb: "Act", glyph: "M3 12h12.2l-4.6-4.6L12 6l7 7-7 7-1.4-1.4 4.6-4.6H3v-2Z" }
];

const tiers: { ring: 1 | 2 | 3; label: string }[] = [
    { ring: 1, label: "CORE" },
    { ring: 2, label: "RELIABLE" },
    { ring: 3, label: "ENTERPRISE" }
];

const painted = new Set<string>(paintedKeys);

// Buildings that come in numbers: once one stands, dragging the portrait again adds another.
const repeatable = new Set(["skills", "mcp"]);
const art = (key: string, state: "active" | "dormant") =>
    painted.has(key) ? `${import.meta.env.BASE_URL}art/buildings/${key}-${state}.webp` : null;

const natureVar: Record<Nature, string> = { Data: "var(--data)", Decision: "var(--decision)", Direction: "var(--direction)", Identity: "#fff3e0" };

// The command card: the base's buildings as portraits, by district and tier, the way an RTS
// shows what can be built. Drag a portrait onto the map to build it; click it to light its
// slot; a built one is online, and clicking it selects it on the map.
export function BuildSidebar({ map, placingKey, onChoose, onSelect, onDragging }: BuildSidebarProps) {
    const [district, setDistrict] = useState<District>("Data");
    const [hovered, setHovered] = useState<string | null>(null);
    const carried = useRef<HTMLDivElement | null>(null);
    const [carrying, setCarrying] = useState<Building | null>(null);

    const press = useRef<{ building: Building; x: number; y: number; started: boolean } | null>(null);
    const last = useRef({ x: -200, y: -200, overMap: false });
    const dragging = useRef(onDragging);
    dragging.current = onDragging;

    // Carrying is done with plain pointer events, so it works the same in every browser, inside
    // an embedded page and on touch: press a portrait, move a few pixels, and it lifts off.
    useEffect(() => {
        const place = () => {
            const element = carried.current;

            if (element) {
                const { x, y, overMap } = last.current;
                element.style.transform = `translate(${x - 48}px, ${y - 64}px) scale(${overMap ? 0.4 : 1})`;
                element.style.opacity = overMap ? "0" : "1";
            }
        };

        const move = (event: PointerEvent) => {
            const held = press.current;

            if (!held) {
                return;
            }

            if (!held.started && Math.hypot(event.clientX - held.x, event.clientY - held.y) > 6) {
                held.started = true;
                setCarrying(held.building);
                play("lift");
                dragging.current(held.building.capability.key);
            }

            if (held.started) {
                const overMap = document.elementFromPoint(event.clientX, event.clientY)?.closest(".map") != null;
                last.current = { x: event.clientX, y: event.clientY, overMap };
                place();
                carry({ key: held.building.capability.key, clientX: event.clientX, clientY: event.clientY, phase: "move" });
            }
        };

        const end = (event: PointerEvent, phase: "drop" | "cancel") => {
            const held = press.current;
            press.current = null;

            if (held?.started) {
                carry({ key: held.building.capability.key, clientX: event.clientX, clientY: event.clientY, phase });
                setCarrying(null);
                dragging.current(null);
            }
        };

        const up = (event: PointerEvent) => end(event, "drop");
        const cancel = (event: PointerEvent) => end(event, "cancel");
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", cancel);

        return () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", cancel);
        };
    }, []);

    useEffect(() => {
        if (carrying && carried.current) {
            const { x, y } = last.current;
            carried.current.style.transform = `translate(${x - 48}px, ${y - 64}px)`;
        }
    }, [carrying]);

    const next = map.readiness.profiles.find(profile => !profile.reached);
    const objectives = new Set(next?.missing.flatMap(missing => missing.anyOf) ?? []);
    const all = [map.hq, ...map.buildings];
    const focus = all.find(building => building.capability.key === (hovered ?? placingKey)) ?? null;

    const stats = useMemo(() => Object.fromEntries(districts.map(({ nature }) => {
        const members = map.buildings.filter(building => building.capability.nature === nature);

        return [nature, { built: members.filter(building => building.present).length, total: members.length }];
    })), [map.buildings]) as Record<District, { built: number; total: number }>;

    const lift = (event: ReactPointerEvent, building: Building) => {
        if (event.button !== 0) {
            return;
        }

        press.current = { building, x: event.clientX, y: event.clientY, started: false };
        last.current = { x: event.clientX, y: event.clientY, overMap: false };
    };

    const tile = (building: Building) => {
        const { key, nature } = building.capability;
        const built = building.present;
        const portrait = art(key, built ? "active" : "dormant");
        const objective = !built && objectives.has(key);
        const many = repeatable.has(key);
        const depots = many ? map.sources.filter(source => source.ownerKey === key).length : 0;
        const issues = building.issues.length + building.companions.reduce((count, companion) => count + companion.issues.length, 0);

        return (
            <button
                key={key}
                type="button"
                draggable={false}
                className={"unit" + (built ? " online" : "") + (many ? " repeatable" : "") + (placingKey === key ? " placing" : "") + (objective ? " objective" : "") + (building.capability.inferred ? " frontier" : "")}
                style={{ "--tone": natureVar[nature] } as CSSProperties}
                title={built && many ? "Drag again to add another depot" : undefined}
                aria-label={`${building.capability.building}${built ? (many ? `, ${depots} online, drag to add another` : ", online") : ", drag onto the map to build"}`}
                onMouseEnter={() => setHovered(key)}
                onMouseLeave={() => setHovered(current => (current === key ? null : current))}
                onFocus={() => setHovered(key)}
                onPointerDown={event => { if (!built || many) { lift(event, building); } }}
                onClick={() => (built ? onSelect(key) : onChoose(key))}>
                <span className="unit-frame">
                    {portrait
                        ? <img src={portrait} alt="" draggable={false} loading="lazy" />
                        : <span className="unit-blueprint" aria-hidden="true">{building.capability.building.split(" ").map(word => word[0]).join("").slice(0, 3)}</span>}
                </span>
                <span className="unit-name">{building.capability.building}</span>
                {built && !many && <span className="unit-badge online" aria-hidden="true">●</span>}
                {built && many && <span className="unit-badge count" aria-hidden="true">×{depots}<i>+</i></span>}
                {objective && <span className="unit-badge objective" aria-hidden="true">★</span>}
                {issues > 0 && <span className="unit-badge issue" aria-hidden="true">!</span>}
            </button>
        );
    };

    const members = map.buildings.filter(building => building.capability.nature === district);

    return (
        <aside className="armory" aria-label="Build panel" style={{ "--tone": natureVar[district] } as CSSProperties}>
            <header className="armory-head">
                <span className="armory-title">COMMAND</span>
                <span className="armory-sub">{map.hq.present ? "Drag to build · click to aim" : "Ignite the HQ to begin"}</span>
            </header>

            {!map.hq.present
                ? (
                    <button
                        type="button"
                        draggable={false}
                        className={"ignite" + (placingKey === "brain" ? " placing" : "")}
                        onClick={() => onChoose("brain")}
                        onPointerDown={event => lift(event, map.hq)}
                        onMouseEnter={() => setHovered("brain")}
                        onMouseLeave={() => setHovered(null)}>
                        <img src={art("brain", "active")!} alt="" draggable={false} />
                        <span className="ignite-label">IGNITE THE HQ</span>
                        <span className="ignite-sub">Drag the brain to the centre. Every agent starts here.</span>
                    </button>
                )
                : (
                    <button type="button" className="hq-card" onClick={() => onSelect("brain")} onMouseEnter={() => setHovered("brain")} onMouseLeave={() => setHovered(null)}>
                        <img src={art("brain", "active")!} alt="" draggable={false} />
                        <span>
                            <b>Orchestration HQ</b>
                            <small>{map.hq.issues.length ? `${map.hq.issues.length} issue${map.hq.issues.length > 1 ? "s" : ""}` : "Online"}</small>
                        </span>
                    </button>
                )}

            <nav className="districts" role="tablist" aria-label="Districts">
                {districts.map(each => {
                    const { built, total } = stats[each.nature];
                    const share = total ? built / total : 0;

                    return (
                        <button
                            key={each.nature}
                            type="button"
                            role="tab"
                            aria-selected={district === each.nature}
                            className={"district" + (district === each.nature ? " on" : "")}
                            style={{ "--tone": natureVar[each.nature], "--share": `${share * 360}deg` } as CSSProperties}
                            onClick={() => setDistrict(each.nature)}>
                            <span className="district-dial">
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={each.glyph} /></svg>
                            </span>
                            <span className="district-name">{each.label}</span>
                            <span className="district-count">{built}/{total}</span>
                        </button>
                    );
                })}
            </nav>

            <div className="tiers">
                {tiers.map(({ ring, label }) => {
                    const row = members.filter(building => building.capability.ring === ring);

                    return row.length === 0 ? null : (
                        <section key={ring} className="tier">
                            <h3><span className="tier-pips">{"◆".repeat(ring)}</span>{label}</h3>
                            <div className="units">{row.map(tile)}</div>
                        </section>
                    );
                })}
            </div>

            {next && (
                <section className="objectives" aria-label="Next tier">
                    <h3>NEXT TIER · {next.profile.toUpperCase()}</h3>
                    <ul>
                        {next.missing.map(missing => (
                            <li key={missing.label}><span className="star">★</span>{missing.label}</li>
                        ))}
                    </ul>
                </section>
            )}

            <section className={"dossier" + (focus ? " on" : "")} aria-live="polite">
                {focus
                    ? (
                        <>
                            <div className="dossier-art" style={{ "--tone": natureVar[focus.capability.nature] } as CSSProperties}>
                                {art(focus.capability.key, "active")
                                    ? <img src={art(focus.capability.key, "active")!} alt="" />
                                    : <span className="unit-blueprint big">{focus.capability.building.split(" ").map(word => word[0]).join("").slice(0, 3)}</span>}
                            </div>
                            <div className="dossier-text">
                                <b>{focus.capability.building}</b>
                                <span className="dossier-meta">
                                    <code>{focus.capability.key}</code> · {focus.capability.nature === "Identity" ? "Centre" : `${focus.capability.nature} district`} · {tiers.find(each => each.ring === focus.capability.ring)?.label ?? "HQ"}
                                </span>
                                <p>{focus.capability.description}</p>
                                <span className={"dossier-state" + (focus.present ? " online" : "")}>
                                    {focus.present ? "ONLINE" : objectives.has(focus.capability.key) ? `★ BUILDS TOWARD ${next?.profile.toUpperCase()}` : "NOT BUILT"}
                                </span>
                            </div>
                        </>
                    )
                    : <p className="dossier-empty">Point at a building to read its dossier.</p>}
            </section>

            {carrying && (
                <div ref={carried} className="carried" aria-hidden="true" style={{ "--tone": natureVar[carrying.capability.nature] } as CSSProperties}>
                    {art(carrying.capability.key, "active")
                        ? <img src={art(carrying.capability.key, "active")!} alt="" />
                        : <span className="unit-blueprint big">{carrying.capability.building.split(" ").map(word => word[0]).join("").slice(0, 3)}</span>}
                    <span className="carried-label">{carrying.capability.building}</span>
                </div>
            )}
        </aside>
    );
}

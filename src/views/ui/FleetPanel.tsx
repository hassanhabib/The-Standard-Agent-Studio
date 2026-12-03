// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useEffect, useRef, useState } from "react";
import type { FleetMember } from "../../models/fleets/fleetMember";
import type { StudioMap } from "../../models/studios/studioMap";
import type { IRunService } from "../../services/foundations/runs/runService";
import { checkMember, runMember, useFleetRuns } from "../state/useFleetRuns";

interface FleetPanelProps {
    fleet: FleetMember[];
    map: StudioMap;
    live: boolean;
    runs: IRunService;
    onFleet: (fleet: FleetMember[]) => void;
    onLive: (live: boolean) => void;
}

const isLocalUrl = (url: string): boolean => {
    try {
        return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
    } catch {
        return false;
    }
};

// The agents the Studio watches: hosts that serve a real agent. A prompt sent from here runs on
// every host at once, and each frame the hosts stream is drawn on the map as it arrives.
export function FleetPanel({ fleet, map, live, runs, onFleet, onLive }: FleetPanelProps) {
    const [name, setName] = useState("");
    const [url, setUrl] = useState("");
    const [prompt, setPrompt] = useState("");
    const [open, setOpen] = useState(true);
    const statuses = useFleetRuns(state => state.statuses);
    const latestMap = useRef(map);
    latestMap.current = map;

    useEffect(() => {
        fleet.forEach(member => void checkMember(runs, member));
    }, [fleet, runs]);

    const add = () => {
        const id = `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
        const member: FleetMember = { id, name: name.trim(), url: url.trim(), primary: fleet.length === 0, remote: !isLocalUrl(url.trim()) };
        onFleet([...fleet, member]);
        setName("");
        setUrl("");
    };

    const makePrimary = (id: string) => onFleet(fleet.map(member => ({ ...member, primary: member.id === id })));

    const sendToAll = () => {
        onLive(true);
        fleet.forEach(member => void runMember(runs, member, prompt, () => latestMap.current));
    };

    return (
        <section className={`fleet-panel${open ? "" : " closed"}`} aria-label="Live fleet">
            <button type="button" className="fleet-head" onClick={() => setOpen(!open)}>
                <span>LIVE FLEET</span>
                <span className="fleet-count">{fleet.length} {fleet.length === 1 ? "agent" : "agents"}</span>
            </button>
            {open && (
                <div className="fleet-body">
                    <label className="toggle">
                        <input type="checkbox" checked={live} onChange={event => onLive(event.target.checked)} /> Draw real runs only
                    </label>
                    <ul>
                        {fleet.map(member => (
                            <li key={member.id} className={`fleet-member ${statuses[member.id]?.state ?? "unknown"}`}>
                                <div className="fleet-member-head">
                                    <b>{member.name}</b>
                                    {member.primary
                                        ? <span className="fleet-tag">this map</span>
                                        : <button type="button" className="fleet-tag" title="Draw this agent's runs through the buildings on the map" onClick={() => makePrimary(member.id)}>{member.remote ? "remote" : "local"}</button>}
                                    <span className="fleet-state">{statuses[member.id]?.state ?? "unknown"}</span>
                                    <button type="button" className="icon" title="Stop watching this agent" onClick={() => onFleet(fleet.filter(each => each.id !== member.id))}>✕</button>
                                </div>
                                <code>{member.url}</code>
                                {statuses[member.id]?.text && <p className="fleet-answer">{statuses[member.id].text}</p>}
                            </li>
                        ))}
                    </ul>
                    <form className="fleet-add" onSubmit={event => { event.preventDefault(); add(); }}>
                        <input aria-label="Agent name" placeholder="Name" value={name} onChange={event => setName(event.target.value)} />
                        <input aria-label="Agent host address" placeholder="http://host:5101" value={url} onChange={event => setUrl(event.target.value)} />
                        <button type="submit" disabled={!name.trim() || !url.trim()}>Watch</button>
                    </form>
                    <form className="fleet-prompt" onSubmit={event => { event.preventDefault(); sendToAll(); }}>
                        <textarea aria-label="Prompt" placeholder="Ask every agent in the fleet…" value={prompt} onChange={event => setPrompt(event.target.value)} rows={2} />
                        <button type="submit" className="primary" disabled={!prompt.trim() || fleet.length === 0}>▶ Run on all</button>
                    </form>
                </div>
            )}
        </section>
    );
}

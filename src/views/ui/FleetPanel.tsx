// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useEffect, useRef, useState } from "react";
import type { FleetMember } from "../../models/fleets/fleetMember";
import type { StudioMap } from "../../models/studios/studioMap";
import type { IRunService } from "../../services/foundations/runs/runService";
import { LiveTraffic } from "../engine/liveTraffic";
import { emitLive } from "../state/liveBus";

interface FleetPanelProps {
    fleet: FleetMember[];
    map: StudioMap;
    live: boolean;
    runs: IRunService;
    onFleet: (fleet: FleetMember[]) => void;
    onLive: (live: boolean) => void;
}

type MemberStatus = { state: "unknown" | "alive" | "down" | "running" | "answered" | "failed"; text: string };

const isLocalUrl = (url: string): boolean => {
    try {
        return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
    } catch {
        return false;
    }
};

const traffic = new LiveTraffic();

// The agents the Studio watches: hosts that serve a real agent. A prompt sent from here runs on
// every host at once, and each frame the hosts stream is drawn on the map as it arrives.
export function FleetPanel({ fleet, map, live, runs, onFleet, onLive }: FleetPanelProps) {
    const [name, setName] = useState("");
    const [url, setUrl] = useState("");
    const [prompt, setPrompt] = useState("");
    const [status, setStatus] = useState<Record<string, MemberStatus>>({});
    const [open, setOpen] = useState(true);
    const latestMap = useRef(map);
    latestMap.current = map;

    const report = (id: string, next: MemberStatus) => setStatus(current => ({ ...current, [id]: next }));

    const check = (member: FleetMember) => runs.retrieveHeartbeatAsync(member)
        .then(text => report(member.id, { state: "alive", text }))
        .catch(error => report(member.id, { state: "down", text: describe(error) }));

    useEffect(() => {
        fleet.forEach(check);
    }, [fleet]);

    const add = () => {
        const id = `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
        const member: FleetMember = { id, name: name.trim(), url: url.trim(), primary: fleet.length === 0, remote: !isLocalUrl(url.trim()) };
        onFleet([...fleet, member]);
        setName("");
        setUrl("");
    };

    const send = async (member: FleetMember, text: string) => {
        report(member.id, { state: "running", text: "Running…" });
        emitLive(traffic.beginRun(member, latestMap.current, text));
        let answer = "";

        try {
            for await (const event of runs.streamRunAsync(member, text)) {
                emitLive(traffic.translate(member, event, latestMap.current));

                if (event.type === "Response") {
                    answer += event.content;
                }
            }

            report(member.id, { state: "answered", text: answer || "The run ended without an answer." });
        } catch (error) {
            report(member.id, { state: "failed", text: describe(error) });
        }
    };

    const sendToAll = () => {
        onLive(true);
        fleet.forEach(member => void send(member, prompt));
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
                            <li key={member.id} className={`fleet-member ${status[member.id]?.state ?? "unknown"}`}>
                                <div className="fleet-member-head">
                                    <b>{member.name}</b>
                                    <span className="fleet-tag">{member.primary ? "this map" : member.remote ? "remote" : "local"}</span>
                                    <span className="fleet-state">{status[member.id]?.state ?? "unknown"}</span>
                                    <button type="button" className="icon" title="Stop watching this agent" onClick={() => onFleet(fleet.filter(each => each.id !== member.id))}>✕</button>
                                </div>
                                <code>{member.url}</code>
                                {status[member.id]?.text && <p className="fleet-answer">{status[member.id].text}</p>}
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

function describe(error: unknown): string {
    const inner = (error as { innerException?: { innerException?: Error; data?: Map<string, string[]> } })?.innerException;
    const reasons = inner?.data ? [...inner.data.values()].flat() : [];

    return reasons.length
        ? reasons.join("; ")
        : inner?.innerException?.message ?? (error as Error)?.message ?? "The run failed.";
}

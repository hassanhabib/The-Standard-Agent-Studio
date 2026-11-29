// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import type { Nature } from "../../../models/capabilities/nature";
import type { AgentDocument, JsonValue } from "../../../models/documents/agentDocument";
import type { Source, SourceKind } from "../../../models/frontiers/source";

export interface ISourceService {
    retrieveAllSources(document: AgentDocument): Source[];
}

type Record_ = Record<string, JsonValue>;

const isRecord = (value: JsonValue | undefined): value is Record_ =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const listOf = (value: JsonValue | undefined): JsonValue[] =>
    value === undefined || value === false || value === null ? [] : Array.isArray(value) ? value : [value];

const hostOf = (url: string): string => {
    try {
        return new URL(url).host || url;
    } catch {
        return url;
    }
};

const isRemote = (value: string): boolean => /^[a-z][a-z0-9+.-]*:\/\//i.test(value);

// A remote address shown without its scheme and trailing slash: host and path are what tell
// one depot from another.
const addressOf = (url: string): string => {
    try {
        const parsed = new URL(url);
        const path = parsed.pathname.replace(/\/+$/, "");

        return parsed.host + path || url;
    } catch {
        return url;
    }
};

// A model served from this machine (an Ollama on localhost) is home; any other host is remote.
const isLocalHost = (url: string): boolean => {
    try {
        return ["localhost", "127.0.0.1", "[::1]", "::1", "0.0.0.0"].includes(new URL(url).hostname);
    } catch {
        return false;
    }
};

const stringAt = (value: JsonValue | undefined, key: string): string | undefined =>
    isRecord(value) && typeof value[key] === "string" ? value[key] as string : undefined;

// The frontier of a document: every place outside the agent that one of its buildings reaches.
// It reads values only; nothing is fetched or started.
export class SourceService implements ISourceService {
    public retrieveAllSources(document: AgentDocument): Source[] {
        const sources: Source[] = [];
        const seen = new Set<string>();

        const add = (kind: SourceKind, label: string, ownerKey: string, nature: Nature, extra: Partial<Source> = {}) => {
            let id = `${kind}:${label}`;

            if (kind === "model" && seen.has(id)) {
                return;
            }

            for (let n = 2; seen.has(id); n++) {
                id = `${kind}:${label}#${n}`;
            }

            seen.add(id);
            sources.push({ id, kind, label, ownerKey, nature, ...extra });
        };

        for (const key of ["brain", "nativeBrain", "nativeBrainAnthropic", "gate", "judge", "contract"]) {
            const value = document[key];
            const model = stringAt(value, "model");
            const url = stringAt(value, "apiUrl");

            if (model || url) {
                add("model", [model, url ? hostOf(url) : undefined].filter(Boolean).join(" · "), key, "Identity", { remote: !!url && !isLocalHost(url) });
            }
        }

        listOf(document.skills).forEach((folder, entryIndex) => {
            if (typeof folder === "string") {
                const remote = isRemote(folder);
                add("skills", remote ? addressOf(folder) : folder, "skills", "Data", { entryIndex, remote });
            }
        });

        const knowledge = typeof document.knowledge === "string" ? document.knowledge : stringAt(document.knowledge, "path");
        if (knowledge) {
            add("knowledge", knowledge, "knowledge", "Data", { remote: isRemote(knowledge) });
        }

        if (typeof document.memory === "string") {
            add("memory", document.memory, "memory", "Data", { remote: isRemote(document.memory) });
        }

        const sessions = typeof document.sessions === "string" ? document.sessions : stringAt(document.sessions, "path");
        if (sessions) {
            add("sessions", sessions, "sessions", "Data", { remote: isRemote(sessions) });
        }

        listOf(document.mcp).forEach((server, entryIndex) => {
            if (typeof server === "string") {
                add("mcp", hostOf(server), "mcp", "Direction", { entryIndex, remote: true });
            } else if (isRecord(server)) {
                const url = stringAt(server, "endpointUrl") ?? stringAt(server, "relativeUrl");
                const command = stringAt(server, "command");
                const args = Array.isArray(server.arguments) ? server.arguments.filter(arg => typeof arg === "string") : [];
                const label = url ? hostOf(url) : [command, ...args].filter(Boolean).join(" ");

                if (label) {
                    add("mcp", label, "mcp", "Direction", { entryIndex, remote: !!url });
                }
            }
        });

        listOf(document.agents).forEach((member, index) => {
            if (typeof member === "string") {
                add("agent", member, "agents", "Direction", Array.isArray(document.agents) ? { agentIndex: index } : {});
            } else if (isRecord(member)) {
                add("agent", stringAt(member, "name") ?? `agent ${index + 1}`, "agents", "Direction", { agentIndex: index });
            }
        });

        if (typeof document.audit === "string") {
            add("sink", document.audit, "audit", "Decision", { remote: isRemote(document.audit) });
        }

        if (document.telemetry === true || typeof document.telemetry === "string") {
            // Telemetry goes to a collector: on by default it is the OpenTelemetry exporter, off the machine.
            add("sink", document.telemetry === true ? "OpenTelemetry" : document.telemetry, "telemetry", "Decision", { remote: document.telemetry === true || isRemote(document.telemetry) });
        }

        const log = typeof document.logTo === "string" ? document.logTo : stringAt(document.logTo, "path");
        if (log) {
            add("sink", log, "logTo", "Decision", { remote: isRemote(log) });
        }

        return sources;
    }
}

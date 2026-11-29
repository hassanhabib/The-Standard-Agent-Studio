// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { JsonValue } from "../../models/documents/agentDocument";

interface DepotDialogProps {
    kind: "skills" | "mcp";
    count: number;
    onBuild: (entry: JsonValue) => void;
    onCancel: () => void;
}

type Where = "local" | "remote";

const copy = {
    skills: {
        title: "New Skills Depot",
        local: { label: "Local folder", hint: "A folder of skills on this machine.", placeholder: "Skills/Team" },
        remote: { label: "Remote source", hint: "Skills served from a URL.", placeholder: "https://skills.example.com/pack" }
    },
    mcp: {
        title: "New MCP Uplink",
        local: { label: "Local command", hint: "A server this machine starts, such as npx.", placeholder: "npx -y @modelcontextprotocol/server-filesystem ." },
        remote: { label: "Remote server", hint: "A server reached by URL.", placeholder: "https://mcp.example.com/" }
    }
};

const art = (key: string) => `${import.meta.env.BASE_URL}art/buildings/${key}-active.webp`;

// The build order for one more depot: where its skills or tools come from, local or remote.
// Each confirmed order adds one entry to the list in agent.json and one building to the map.
export function DepotDialog({ kind, count, onBuild, onCancel }: DepotDialogProps) {
    const [where, setWhere] = useState<Where>("local");
    const [value, setValue] = useState("");
    const input = useRef<HTMLInputElement>(null);
    const text = copy[kind];

    useEffect(() => { input.current?.focus(); }, [where]);

    const submit = () => {
        const entry = value.trim() || (kind === "skills" && where === "local" ? `Skills${count + 1}` : "");

        if (!entry) {
            input.current?.focus();

            return;
        }

        if (kind === "mcp" && where === "local") {
            const [command, ...args] = entry.split(/\s+/);
            onBuild(args.length ? { command, arguments: args } : { command });
        } else {
            onBuild(entry);
        }
    };

    return (
        <div className="depot-veil" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) { onCancel(); } }}>
            <form
                className="depot-dialog"
                role="dialog"
                aria-label={text.title}
                style={{ "--tone": kind === "skills" ? "var(--data)" : "var(--direction)" } as CSSProperties}
                onSubmit={event => { event.preventDefault(); submit(); }}
                onKeyDown={event => { if (event.key === "Escape") { onCancel(); } }}>
                <header>
                    <img src={art(kind)} alt="" />
                    <span>
                        <b>{text.title}</b>
                        <small>Depot {count + 1}. Where does it draw from?</small>
                    </span>
                </header>

                <div className="depot-choices" role="radiogroup">
                    {(["local", "remote"] as Where[]).map(each => (
                        <button key={each} type="button" role="radio" aria-checked={where === each} className={"depot-choice" + (where === each ? " on" : "")} onClick={() => setWhere(each)}>
                            <span className={"depot-glyph " + each} aria-hidden="true" />
                            <b>{text[each].label}</b>
                            <small>{text[each].hint}</small>
                        </button>
                    ))}
                </div>

                <input ref={input} value={value} onChange={event => setValue(event.target.value)} placeholder={text[where].placeholder} spellCheck={false} aria-label={text[where].label} />

                <footer>
                    <button type="button" onClick={onCancel}>Cancel</button>
                    <button type="submit" className="go">Build</button>
                </footer>
            </form>
        </div>
    );
}

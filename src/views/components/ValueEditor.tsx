// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { useState } from "react";
import type { JsonValue } from "../../models/documents/agentDocument";
import type { JsonSchema } from "../../models/schemas/jsonSchema";
import { defaultFor, isPlainObject, matchesShape, shapeLabels, shapesOf } from "./valueShapes";

interface ValueEditorProps {
    schema: JsonSchema;
    value: JsonValue;
    example?: unknown;
    label: string;
    onChange: (value: JsonValue) => void;
    onOpenAgent?: (index: number) => void;
}

// One editor for any section of the agent document, drawn from its schema: the shapes it may
// take, then the fields of the shape it took. Nothing here is written per capability.
export function ValueEditor({ schema, value, example, label, onChange, onOpenAgent }: ValueEditorProps) {
    const shapes = shapesOf(schema);
    const shape = shapes.find(candidate => matchesShape(candidate, value)) ?? shapes[0];

    return (
        <div className="value-editor">
            {shapes.length > 1 && (
                <div className="shape-picker" role="radiogroup" aria-label={`${label} shape`}>
                    {shapes.map((candidate, index) => (
                        <button
                            key={index}
                            type="button"
                            role="radio"
                            aria-checked={candidate === shape}
                            className={candidate === shape ? "shape on" : "shape"}
                            onClick={() => candidate !== shape && onChange(defaultFor(candidate, example))}>
                            {shapeLabels[candidate.type ?? ""] ?? "Value"}
                        </button>
                    ))}
                </div>
            )}
            <ShapeEditor shape={shape} value={value} label={label} onChange={onChange} onOpenAgent={onOpenAgent} />
        </div>
    );
}

interface ShapeEditorProps {
    shape: JsonSchema;
    value: JsonValue;
    label: string;
    onChange: (value: JsonValue) => void;
    onOpenAgent?: (index: number) => void;
}

function ShapeEditor({ shape, value, label, onChange, onOpenAgent }: ShapeEditorProps) {
    switch (shape.type) {
        case "string":
            return shape.enum
                ? (
                    <select aria-label={label} value={String(value)} onChange={event => onChange(event.target.value)}>
                        {shape.enum.map(name => <option key={name} value={name}>{name}</option>)}
                    </select>
                )
                : <input aria-label={label} type="text" value={String(value ?? "")} onChange={event => onChange(event.target.value)} />;

        case "boolean":
            return shape.const === false
                ? <p className="hint">Turned off: the agent runs without it.</p>
                : (
                    <label className="toggle">
                        <input type="checkbox" checked={value === true} onChange={event => onChange(event.target.checked)} />
                        {value === true ? "On" : "Off"}
                    </label>
                );

        case "integer":
        case "number":
            return (
                <input
                    aria-label={label}
                    type="number"
                    step={shape.type === "integer" ? 1 : "any"}
                    value={typeof value === "number" ? value : ""}
                    onChange={event => onChange(event.target.value === "" ? 0 : Number(event.target.value))} />
            );

        case "array":
            return <ListEditor shape={shape} value={Array.isArray(value) ? value : []} label={label} onChange={onChange} onOpenAgent={onOpenAgent} />;

        case "object":
            return shape.properties
                ? <FieldsEditor shape={shape} value={isPlainObject(value) ? value : {}} onChange={onChange} />
                : <JsonTextEditor value={value} label={label} onChange={onChange} />;

        default:
            return <JsonTextEditor value={value} label={label} onChange={onChange} />;
    }
}

function ListEditor({ shape, value, label, onChange, onOpenAgent }: ShapeEditorProps & { value: JsonValue[] }) {
    const items = shape.items ?? { type: "string" };
    const replace = (index: number, entry: JsonValue) => onChange(value.map((each, at) => (at === index ? entry : each)));

    return (
        <div className="list-editor">
            {value.map((entry, index) => (
                <div className="list-row" key={index}>
                    {onOpenAgent && isPlainObject(entry)
                        ? (
                            <div className="inline-agent">
                                <span className="agent-dot" aria-hidden="true" />
                                <span>{typeof entry.name === "string" && entry.name ? entry.name : "unnamed agent"}</span>
                                <button type="button" className="link" onClick={() => onOpenAgent(index)}>Open</button>
                            </div>
                        )
                        : <ValueEditor schema={items} value={entry} label={`${label} ${index + 1}`} onChange={next => replace(index, next)} />}
                    <button
                        type="button"
                        className="icon"
                        aria-label={`Remove ${label} ${index + 1}`}
                        onClick={() => onChange(value.filter((_, at) => at !== index))}>×</button>
                </div>
            ))}
            <div className="list-actions">
                <button type="button" onClick={() => onChange([...value, defaultFor(shapesOf(items)[0])])}>Add entry</button>
                {onOpenAgent && (
                    <button type="button" onClick={() => onChange([...value, { name: `agent-${value.length + 1}`, brain: { apiUrl: "https://api.peerllm.com/v1/", model: "LLooMA2.0" } }])}>
                        Add inline agent
                    </button>
                )}
            </div>
        </div>
    );
}

function FieldsEditor({ shape, value, onChange }: { shape: JsonSchema; value: Record<string, JsonValue>; onChange: (value: JsonValue) => void }) {
    const required = new Set(shape.required ?? []);

    return (
        <div className="fields">
            {Object.entries(shape.properties ?? {}).map(([name, property]) => {
                const present = name in value;
                const set = (next: JsonValue) => onChange({ ...value, [name]: next });

                return (
                    <div className={present ? "field" : "field absent"} key={name}>
                        <div className="field-head">
                            <label>
                                {!required.has(name) && (
                                    <input
                                        type="checkbox"
                                        aria-label={`Use ${name}`}
                                        checked={present}
                                        onChange={event => {
                                            if (event.target.checked) {
                                                set(defaultFor(shapesOf(property)[0]));
                                            } else {
                                                const { [name]: _removed, ...rest } = value;
                                                onChange(rest);
                                            }
                                        }} />
                                )}
                                <code>{name}</code>
                                {required.has(name) && <span className="required">required</span>}
                            </label>
                        </div>
                        {present && <ValueEditor schema={property} value={value[name]} label={name} onChange={set} />}
                    </div>
                );
            })}
        </div>
    );
}

function JsonTextEditor({ value, label, onChange }: { value: JsonValue; label: string; onChange: (value: JsonValue) => void }) {
    const [text, setText] = useState(() => JSON.stringify(value ?? {}, null, 2));
    const [error, setError] = useState<string | null>(null);

    return (
        <div>
            <textarea
                aria-label={label}
                className="code"
                rows={6}
                value={text}
                onChange={event => {
                    setText(event.target.value);

                    try {
                        onChange(JSON.parse(event.target.value) as JsonValue);
                        setError(null);
                    } catch {
                        setError("Not JSON yet.");
                    }
                }} />
            {error && <p className="hint error">{error}</p>}
        </div>
    );
}

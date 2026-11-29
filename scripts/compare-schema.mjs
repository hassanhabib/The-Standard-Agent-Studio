// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// Compares the vendored agent document schema with the one the reference implementation
// emits (Standard.Agents.Host --schema). Key order is not meaning, so the comparison is of
// values. With --write, the emitted schema replaces the vendored one.
import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

const [emittedPath, ...flags] = process.argv.slice(2);
const vendoredPath = new URL("../src/assets/agent-document.schema.json", import.meta.url);
const emitted = JSON.parse(readFileSync(emittedPath, "utf8"));
const vendored = JSON.parse(readFileSync(vendoredPath, "utf8"));

if (flags.includes("--write")) {
    writeFileSync(vendoredPath, JSON.stringify(emitted, null, 2) + "\n");
    console.log("The vendored schema now matches the reference implementation.");
    process.exit(0);
}

if (isDeepStrictEqual(emitted, vendored)) {
    console.log("The vendored schema matches the reference implementation.");
    process.exit(0);
}

const emittedKeys = Object.keys(emitted.properties ?? {});
const vendoredKeys = Object.keys(vendored.properties ?? {});
const added = emittedKeys.filter(key => !vendoredKeys.includes(key));
const removed = vendoredKeys.filter(key => !emittedKeys.includes(key));
const changed = emittedKeys.filter(key => vendoredKeys.includes(key)
    && !isDeepStrictEqual(emitted.properties[key], vendored.properties[key]));

console.error("The agent document schema has drifted from the reference implementation.");
console.error(`  added:   ${added.join(", ") || "none"}`);
console.error(`  removed: ${removed.join(", ") || "none"}`);
console.error(`  changed: ${changed.join(", ") || "none"}`);
console.error("Run: node scripts/compare-schema.mjs <emitted.json> --write, then place any new key in");
console.error("src/models/capabilities/capabilityPlacements.ts.");
process.exit(1);

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// The agent document: the whole configurable surface of a StandardAgent as data, one key per
// builder verb. StandardAgent.FromJson (C#) and StandardAgent.from_json (Python) compose it.
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export type AgentDocument = { [key: string]: JsonValue };

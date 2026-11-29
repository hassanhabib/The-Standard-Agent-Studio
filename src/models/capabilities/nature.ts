// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// The Tri-Nature of an agent (THE-TRI-NATURE-OF-AGENT.md): Data, Decision, Direction, turning
// in one loop. Loop and Boundary hold what belongs to the run and its edges rather than to a
// nature: the loop's own bounds, and the utility and decorating brokers around everything.
export type Nature = "Identity" | "Data" | "Decision" | "Direction" | "Loop" | "Boundary";

export type Region =
    | "Identity"
    | "Retrieval"
    | "Recollection"
    | "Inference"
    | "Guardian"
    | "Perimeter"
    | "Execution"
    | "Bounds"
    | "Edges";

export type Way = "Local" | "External" | "Custom";

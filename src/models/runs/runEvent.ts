// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// A decision of the loop as data (SPEC.md §4.14.2), carried on a Status frame beside its prose.
export interface RunSignal {
    kind: string;
    subjects: string[];
    callId: string | null;
    reason: string | null;
}

// One frame of a real run's stream: the kind of event, its content, and the signal when the
// frame voices a decision.
export interface RunEvent {
    type: string;
    content: string;
    signal?: RunSignal;
}

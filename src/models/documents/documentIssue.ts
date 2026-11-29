// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// One reason a document would not compose, attributed to the top-level key that owns it so
// the anatomy can show it on that capability's slot. An issue with no key is the document's.
export interface DocumentIssue {
    key?: string;
    path: string;
    message: string;
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// A running agent the Studio watches: a host that serves the agent over HTTP. The primary
// member is the agent this map designs; every other member stands with the fleet beyond the
// walls. A member on another machine is remote.
export interface FleetMember {
    id: string;
    name: string;
    url: string;
    primary: boolean;
    remote: boolean;
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

// Where each painted building's ground plate actually sits in its image, measured from the art:
// the centre of the plate's top face and the width between its left and right corners. The
// renderer stands every sprite on its footprint by these, so no building floats or sinks.
export interface SpritePlate {
    height: number;
    centreX: number;
    centreFromBottom: number;
    plateWidth: number;
}

export const spritePlates: Record<string, SpritePlate> = {
    "agents-active": { height: 512, centreX: 255.5, centreFromBottom: 169.0, plateWidth: 401 },
    "agents-dormant": { height: 512, centreX: 255.5, centreFromBottom: 169.0, plateWidth: 401 },
    "allowTools-active": { height: 512, centreX: 255.5, centreFromBottom: 189.8, plateWidth: 399 },
    "allowTools-dormant": { height: 512, centreX: 255.0, centreFromBottom: 189.8, plateWidth: 400 },
    "audit-active": { height: 512, centreX: 255.5, centreFromBottom: 165.5, plateWidth: 405 },
    "audit-dormant": { height: 512, centreX: 255.5, centreFromBottom: 165.8, plateWidth: 405 },
    "brain-active": { height: 512, centreX: 257.0, centreFromBottom: 174.2, plateWidth: 404 },
    "brain-dormant": { height: 512, centreX: 256.5, centreFromBottom: 175.5, plateWidth: 403 },
    "budget-active": { height: 512, centreX: 255.0, centreFromBottom: 166.8, plateWidth: 398 },
    "budget-dormant": { height: 512, centreX: 255.5, centreFromBottom: 167.2, plateWidth: 399 },
    "compensateOnFailure-active": { height: 512, centreX: 256.0, centreFromBottom: 159.0, plateWidth: 410 },
    "compensateOnFailure-dormant": { height: 512, centreX: 256.0, centreFromBottom: 159.0, plateWidth: 410 },
    "constitution-active": { height: 512, centreX: 255.5, centreFromBottom: 159.2, plateWidth: 409 },
    "constitution-dormant": { height: 512, centreX: 256.0, centreFromBottom: 159.0, plateWidth: 410 },
    "consumption-active": { height: 512, centreX: 256.0, centreFromBottom: 162.8, plateWidth: 404 },
    "consumption-dormant": { height: 512, centreX: 256.0, centreFromBottom: 162.8, plateWidth: 404 },
    "contract-active": { height: 512, centreX: 257.5, centreFromBottom: 164.0, plateWidth: 403 },
    "contract-dormant": { height: 512, centreX: 255.5, centreFromBottom: 167.5, plateWidth: 407 },
    "effectLedger-active": { height: 512, centreX: 255.0, centreFromBottom: 168.8, plateWidth: 404 },
    "effectLedger-dormant": { height: 512, centreX: 255.0, centreFromBottom: 169.0, plateWidth: 404 },
    "gate-active": { height: 512, centreX: 256.5, centreFromBottom: 170.2, plateWidth: 399 },
    "gate-dormant": { height: 512, centreX: 255.5, centreFromBottom: 169.0, plateWidth: 397 },
    "judge-active": { height: 512, centreX: 256.0, centreFromBottom: 165.5, plateWidth: 402 },
    "judge-dormant": { height: 512, centreX: 256.0, centreFromBottom: 165.0, plateWidth: 402 },
    "knowledge-active": { height: 512, centreX: 256.0, centreFromBottom: 171.5, plateWidth: 402 },
    "knowledge-dormant": { height: 512, centreX: 255.5, centreFromBottom: 170.5, plateWidth: 401 },
    "logTo-active": { height: 512, centreX: 256.0, centreFromBottom: 172.5, plateWidth: 400 },
    "logTo-dormant": { height: 512, centreX: 255.5, centreFromBottom: 173.0, plateWidth: 401 },
    "maxTurns-active": { height: 576, centreX: 255.5, centreFromBottom: 162.5, plateWidth: 407 },
    "maxTurns-dormant": { height: 576, centreX: 255.5, centreFromBottom: 162.5, plateWidth: 407 },
    "mcp-active": { height: 512, centreX: 255.5, centreFromBottom: 171.0, plateWidth: 399 },
    "mcp-dormant": { height: 512, centreX: 255.0, centreFromBottom: 171.0, plateWidth: 400 },
    "memory-active": { height: 512, centreX: 256.0, centreFromBottom: 163.2, plateWidth: 410 },
    "memory-dormant": { height: 512, centreX: 257.0, centreFromBottom: 185.0, plateWidth: 406 },
    "permissions-active": { height: 512, centreX: 255.5, centreFromBottom: 166.5, plateWidth: 405 },
    "permissions-dormant": { height: 512, centreX: 255.5, centreFromBottom: 166.5, plateWidth: 405 },
    "redact-active": { height: 512, centreX: 256.5, centreFromBottom: 171.2, plateWidth: 403 },
    "redact-dormant": { height: 512, centreX: 256.5, centreFromBottom: 171.5, plateWidth: 403 },
    "requireApproval-active": { height: 512, centreX: 256.0, centreFromBottom: 173.0, plateWidth: 398 },
    "requireApproval-dormant": { height: 512, centreX: 256.0, centreFromBottom: 173.5, plateWidth: 398 },
    "resilience-active": { height: 512, centreX: 256.0, centreFromBottom: 169.0, plateWidth: 398 },
    "resilience-dormant": { height: 512, centreX: 255.5, centreFromBottom: 170.2, plateWidth: 399 },
    "risk-active": { height: 512, centreX: 255.5, centreFromBottom: 167.8, plateWidth: 403 },
    "risk-dormant": { height: 512, centreX: 255.5, centreFromBottom: 167.8, plateWidth: 403 },
    "ruleGate-active": { height: 512, centreX: 255.0, centreFromBottom: 192.0, plateWidth: 396 },
    "ruleGate-dormant": { height: 512, centreX: 256.0, centreFromBottom: 192.0, plateWidth: 396 },
    "ruleJudge-active": { height: 652, centreX: 256.0, centreFromBottom: 161.2, plateWidth: 408 },
    "ruleJudge-dormant": { height: 652, centreX: 256.0, centreFromBottom: 161.2, plateWidth: 408 },
    "screenToolOutput-active": { height: 512, centreX: 255.5, centreFromBottom: 167.0, plateWidth: 399 },
    "screenToolOutput-dormant": { height: 512, centreX: 256.0, centreFromBottom: 166.0, plateWidth: 400 },
    "sessions-active": { height: 512, centreX: 256.0, centreFromBottom: 169.0, plateWidth: 396 },
    "sessions-dormant": { height: 512, centreX: 256.5, centreFromBottom: 169.8, plateWidth: 397 },
    "skills-active": { height: 512, centreX: 254.5, centreFromBottom: 162.2, plateWidth: 407 },
    "skills-dormant": { height: 512, centreX: 253.5, centreFromBottom: 161.0, plateWidth: 403 },
    "telemetry-active": { height: 512, centreX: 256.0, centreFromBottom: 162.0, plateWidth: 406 },
    "telemetry-dormant": { height: 512, centreX: 256.0, centreFromBottom: 162.0, plateWidth: 406 },
    "tools-active": { height: 512, centreX: 255.5, centreFromBottom: 171.2, plateWidth: 397 },
    "tools-dormant": { height: 512, centreX: 255.5, centreFromBottom: 170.5, plateWidth: 397 }
};

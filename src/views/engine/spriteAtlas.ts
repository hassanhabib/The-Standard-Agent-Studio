// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { Assets, Texture } from "pixi.js";

// The painted buildings of docs/art-direction.md, normalized to one footprint: a 512 px canvas
// whose ground plate is 384 px wide with its bottom tip at y = 460. A building without art
// keeps its placeholder; a building with only one state borrows it and the map lights it.
export const paintedKeys = [
    "allowTools", "audit", "brain", "budget", "constitution", "consumption", "contract", "gate", "judge",
    "knowledge", "logTo", "maxTurns", "mcp", "memory", "permissions", "redact", "requireApproval", "resilience",
    "ruleGate", "ruleJudge", "screenToolOutput", "sessions", "skills", "telemetry", "tools"
] as const;

export const spriteFrame = { size: 512, plateWidth: 384, plateCentreY: 364 };

export interface BuildingTextures {
    active?: Texture;
    dormant?: Texture;
}

export type SpriteAtlas = Map<string, BuildingTextures>;

const artUrl = (key: string, state: "active" | "dormant") =>
    `${import.meta.env.BASE_URL}art/buildings/${key}-${state}.webp`;

async function loadOne(url: string): Promise<Texture | undefined> {
    try {
        return await Assets.load<Texture>(url);
    } catch {
        return undefined;
    }
}

export async function loadSpriteAtlas(): Promise<SpriteAtlas> {
    const atlas: SpriteAtlas = new Map();

    await Promise.all(paintedKeys.map(async key => {
        const [active, dormant] = await Promise.all([loadOne(artUrl(key, "active")), loadOne(artUrl(key, "dormant"))]);

        if (active || dormant) {
            atlas.set(key, { active, dormant });
        }
    }));

    return atlas;
}

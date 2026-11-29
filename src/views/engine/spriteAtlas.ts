// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { Assets, Rectangle, Texture, type Sprite } from "pixi.js";
import { spritePlates, type SpritePlate } from "./spritePlates";

// The painted buildings of docs/art-direction.md, normalized to 512 px wide canvases (taller
// where a tower needs the room) and stood on their footprints by their measured plates. A building without art
// keeps its placeholder; a building with only one state borrows it and the map lights it.
export const paintedKeys = [
    "agents", "allowTools", "audit", "brain", "budget", "compensateOnFailure", "constitution", "consumption", "contract",
    "effectLedger", "gate", "judge", "knowledge", "logTo", "maxTurns", "mcp", "memory", "permissions", "redact",
    "requireApproval", "resilience", "risk", "ruleGate", "ruleJudge", "screenToolOutput", "sessions", "skills",
    "telemetry", "tools"
] as const;

export const spriteFrame = { size: 512, plateWidth: 384, plateCentreY: 364 };

const plates = new WeakMap<Texture, SpritePlate>();
const fallback: SpritePlate = { height: spriteFrame.size, centreX: spriteFrame.size / 2, centreFromBottom: spriteFrame.size - spriteFrame.plateCentreY, plateWidth: spriteFrame.plateWidth };

// The measured plate of a texture: where its ground plate's centre is and how wide it is.
export const plateOf = (texture: Texture): SpritePlate => plates.get(texture) ?? fallback;

// Stands a painted building on a footprint `width` wide centred on the sprite's position, by
// its own measured plate, so tall towers and wide walls all meet the ground the same way.
export function standOnPlate(sprite: Sprite, width: number): { top: number; bottom: number } {
    const plate = plateOf(sprite.texture);
    const height = sprite.texture.height;
    const scale = width / plate.plateWidth;
    sprite.anchor.set(plate.centreX / sprite.texture.width, (height - plate.centreFromBottom) / height);
    sprite.scale.set(scale);

    return { top: -(height - plate.centreFromBottom) * scale, bottom: plate.centreFromBottom * scale };
}

export interface BuildingTextures {
    active?: Texture;
    dormant?: Texture;
}

export type SpriteAtlas = Map<string, BuildingTextures>;

const artUrl = (key: string, state: "active" | "dormant") =>
    `${import.meta.env.BASE_URL}art/buildings/${key}-${state}.webp`;

async function loadOne(url: string, name: string): Promise<Texture | undefined> {
    try {
        const texture = await Assets.load<Texture>(url);
        const plate = spritePlates[name];

        if (plate) {
            plates.set(texture, plate);
        }

        return texture;
    } catch {
        return undefined;
    }
}

export async function loadSpriteAtlas(): Promise<SpriteAtlas> {
    const atlas: SpriteAtlas = new Map();

    await Promise.all(paintedKeys.map(async key => {
        const [active, dormant] = await Promise.all([loadOne(artUrl(key, "active"), `${key}-active`), loadOne(artUrl(key, "dormant"), `${key}-dormant`)]);

        if (active || dormant) {
            atlas.set(key, { active, dormant });
        }
    }));

    return atlas;
}

// The squads that walk the map and the small effects that ride the traffic: a squad strip of
// eight facings (N, NE, E, SE, S, SW, W, NW), a tintable packet cube and the approval padlock.
export interface UnitArt {
    squad: Texture[];
    packet?: Texture;
    padlock?: Texture;
}

export const facings = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

// The facing, of the eight, nearest a heading on screen; north is up.
export const facingOf = (dx: number, dy: number): number =>
    ((Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) % 8) + 8) % 8;

const effectUrl = (path: string) => `${import.meta.env.BASE_URL}art/${path}.webp`;

export async function loadUnitArt(): Promise<UnitArt> {
    const [strip, packet, padlock] = await Promise.all([
        loadOne(effectUrl("units/squad"), "squad"), loadOne(effectUrl("effects/packet"), "packet"), loadOne(effectUrl("effects/padlock"), "padlock")]);

    const squad = strip
        ? facings.map((_, index) => {
            const size = strip.height;

            return new Texture({ source: strip.source, frame: new Rectangle(index * size, 0, size, size) });
        })
        : [];

    return { squad, packet, padlock };
}

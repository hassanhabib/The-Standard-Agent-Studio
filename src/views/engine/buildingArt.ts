// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { BlurFilter, Container, Graphics } from "pixi.js";
import type { Nature } from "../../models/capabilities/nature";
import { natureColors, steel } from "./palette";

// Placeholder art until the painted buildings of docs/art-direction.md arrive: an isometric
// silhouette per kind of building, dark steel that glows in its nature's color once built.
type Silhouette = "block" | "tower" | "dome" | "wall" | "dish";

const silhouettes: Record<string, Silhouette> = {
    memory: "tower", judge: "tower", ruleJudge: "tower", constitution: "tower", logTo: "tower", maxTurns: "tower",
    sessions: "dome", requireApproval: "dome", agents: "dome", effectLedger: "dome",
    allowTools: "wall", ruleGate: "wall",
    telemetry: "dish", mcp: "dish"
};

function prism(g: Graphics, w: number, d: number, h: number, colors: { top: number; left: number; right: number }, alpha: number) {
    g.poly([-w / 2, -h, 0, -h + d / 2, 0, d / 2, -w / 2, 0]).fill({ color: colors.left, alpha });
    g.poly([0, -h + d / 2, w / 2, -h, w / 2, 0, 0, d / 2]).fill({ color: colors.right, alpha });
    g.poly([0, -h - d / 2, w / 2, -h, 0, -h + d / 2, -w / 2, -h]).fill({ color: colors.top, alpha });
}

function cylinder(g: Graphics, rx: number, ry: number, h: number, colors: { top: number; left: number }, alpha: number) {
    g.rect(-rx, -h, rx * 2, h).fill({ color: colors.left, alpha });
    g.ellipse(0, 0, rx, ry).fill({ color: colors.left, alpha });
    g.ellipse(0, -h, rx, ry).fill({ color: colors.top, alpha });
}

export function drawBuilding(key: string, nature: Nature, active: boolean): Container {
    const art = new Container();
    const color = natureColors[nature];
    const faces = active ? steel : { top: steel.dormant, left: steel.dormant, right: steel.dormant };
    const alpha = active ? 1 : 0.55;

    if (active) {
        const glow = new Graphics().ellipse(0, 4, 46, 22).fill({ color: color.glow, alpha: 0.35 });
        glow.filters = [new BlurFilter({ strength: 10 })];
        glow.blendMode = "add";
        art.addChild(glow);
    }

    const body = new Graphics();
    const silhouette = silhouettes[key] ?? "block";

    switch (silhouette) {
        case "tower":
            cylinder(body, 13, 7, 62, faces, alpha);
            body.rect(-3, -56, 6, 44).fill({ color: active ? color.glow : steel.dormant, alpha: active ? 0.9 : 0.4 });
            break;
        case "dome":
            body.ellipse(0, 0, 30, 15).fill({ color: faces.left, alpha });
            body.ellipse(0, -10, 26, 22).fill({ color: faces.top, alpha });
            body.rect(-7, -6, 14, 10).fill({ color: active ? color.glow : steel.dormant, alpha: active ? 0.9 : 0.4 });
            break;
        case "wall":
            prism(body, 70, 12, 18, faces, alpha);
            body.poly([-35, -18, 35, -18, 35, -15, -35, -15]).fill({ color: active ? color.glow : steel.dormant, alpha: active ? 0.9 : 0.3 });
            break;
        case "dish":
            prism(body, 26, 13, 20, faces, alpha);
            body.rect(-2, -44, 4, 26).fill({ color: faces.left, alpha });
            body.ellipse(0, -48, 22, 10).fill({ color: active ? color.glow : faces.top, alpha: active ? 0.85 : alpha });
            break;
        default:
            prism(body, 54, 27, 26, faces, alpha);
            body.poly([-22, -32, 0, -21, 22, -32, 0, -43]).fill({ color: active ? color.glow : steel.dormant, alpha: active ? 0.85 : 0.35 });
    }

    if (active) {
        body.poly([0, -2, 26, -15, 26, -13, 0, 0]).fill({ color: steel.frost, alpha: 0.15 });
    } else {
        body.ellipse(0, 0, 32, 16).stroke({ width: 1, color: color.base, alpha: 0.35 });
    }

    art.addChild(body);

    return art;
}

export function drawHeadquarters(ignited: boolean): { art: Container; core: Graphics } {
    const art = new Container();

    const halo = new Graphics().ellipse(0, 0, 120, 62).fill({ color: ignited ? 0x69f0ae : 0x6b7280, alpha: ignited ? 0.28 : 0.12 });
    halo.filters = [new BlurFilter({ strength: 24 })];
    halo.blendMode = "add";
    art.addChild(halo);

    const ring = new Graphics();
    const arcs: [number, number, number][] = [[150, 270, natureColors.Data.glow], [270, 390, natureColors.Decision.glow], [30, 150, natureColors.Direction.glow]];

    for (const [start, end, color] of arcs) {
        const points: number[] = [];

        for (let angle = start; angle <= end; angle += 4) {
            const radians = (angle * Math.PI) / 180;
            points.push(Math.cos(radians) * 70, Math.sin(radians) * 70 * 0.55);
        }

        ring.poly(points, false).stroke({ width: 4, color: ignited ? color : 0x3a414c, alpha: ignited ? 0.9 : 0.5 });
    }

    art.addChild(ring);

    const body = new Graphics();
    cylinder(body, 48, 26, 58, { top: steel.top, left: steel.left }, 1);

    for (const x of [-26, 0, 26]) {
        body.rect(x - 5, -96 + Math.abs(x) * 0.4, 10, 40).fill({ color: steel.right });
    }

    art.addChild(body);

    const core = new Graphics().ellipse(0, -58, 30, 15).fill({ color: ignited ? 0xfff3e0 : 0x6b7280 });
    core.filters = [new BlurFilter({ strength: 3 })];
    art.addChild(core);

    return { art, core };
}

// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { Application, BitmapText, Container, Graphics, Particle, ParticleContainer, Sprite, Text, TilingSprite, type Texture } from "pixi.js";
import type { Nature } from "../../models/capabilities/nature";
import type { PlacedSource } from "../../models/frontiers/source";
import { frontierBand, ringRadii, sectorArcs, type Sector } from "../../models/layouts/polarLayout";
import type { Building, StudioMap } from "../../models/studios/studioMap";
import { drawBuilding, drawHeadquarters } from "./buildingArt";
import { natureColors } from "./palette";
import { createProceduralTextures, type ProceduralTextures } from "./proceduralTextures";
import { loadSpriteAtlas, spriteFrame, type SpriteAtlas } from "./spriteAtlas";
import { TrafficSimulator, type TrafficEvent, type TrafficStats } from "./traffic";

export interface RendererCallbacks {
    onBuildingTap: (key: string) => void;
    onOpenAgent: (index: number) => void;
    onTraffic: (stats: TrafficStats) => void;
}

export interface RendererView {
    selectedKey: string | null;
    placingKey: string | null;
    simulate: boolean;
}

const squash = 0.55;
const footprint = 124;
const hqFootprint = 290;
const deniedColor = 0xff1744;
const approvalColor = 0xe040fb;
const packetSpeed = 620;
const poolSize = 6000;

type Point = { x: number; y: number };

interface BuildingView {
    key: string;
    nature: Nature;
    root: Container;
    body: Container;
    emissive: Sprite | null;
    glow: Sprite | null;
    present: boolean;
    bornAt: number;
    flash: number;
}

interface Packet {
    from: Point;
    to: Point;
    control: Point;
    t: number;
    duration: number;
    color: number;
    event: TrafficEvent;
    trail: Particle[];
}

interface Spark {
    particle: Particle;
    vx: number;
    vy: number;
    life: number;
    max: number;
    size: number;
}

interface Marker {
    graphic: Container;
    life: number;
    max: number;
}

const natureOf = (sector: Sector) => natureColors[sector];

function iso(radius: number, angle: number): Point {
    const radians = (angle * Math.PI) / 180;

    return { x: radius * Math.cos(radians), y: radius * Math.sin(radians) * squash };
}

function diamond(g: Graphics, x: number, y: number, width: number) {
    return g.poly([x - width / 2, y, x, y - width / 4, x + width / 2, y, x, y + width / 4]);
}

const easeOutBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

// The tactical map. It draws the document as a frozen base seen from the RTS camera: the HQ
// at the centre, the buildings at their slots, the frontier of sources and allied agents
// beyond, and the run as light moving between them. It decides nothing about the document:
// it draws what it is given and reports taps.
export class RtsRenderer {
    private readonly app = new Application();
    private readonly world = new Container();
    private readonly overlay = new Container();
    private readonly districts = new Graphics();
    private readonly frontierGround = new Graphics();
    private readonly roads = new Graphics();
    private readonly fog = new Graphics();
    private readonly groundGlows = new Container();
    private readonly highlights = new Graphics();
    private readonly entities = new Container();
    private readonly effects = new Container();
    private readonly labels = new Container();
    private readonly sourceLabels = new Container();
    private readonly ghost = new Graphics();
    private terrain: TilingSprite | null = null;
    private packets: ParticleContainer | null = null;
    private snow: ParticleContainer | null = null;
    private vignette: Sprite | null = null;
    private textures: ProceduralTextures | null = null;
    private atlas: SpriteAtlas = new Map();
    private views = new Map<string, BuildingView>();
    private places = new Map<string, Point>();
    private previouslyPresent = new Set<string>();
    private flights: Packet[] = [];
    private sparks: Spark[] = [];
    private markers: Marker[] = [];
    private pool: Particle[] = [];
    private free: Particle[] = [];
    private flakes: { particle: Particle; speed: number; drift: number }[] = [];
    private readonly simulator = new TrafficSimulator();
    private lastMap: StudioMap | null = null;
    private lastView: RendererView = { selectedKey: null, placingKey: null, simulate: true };
    private fogTarget = 0;
    private elapsed = 0;
    private extent = ringRadii[3] + 200;
    private stats = { out: 0, in: 0, total: 0, denied: 0, recent: [] as TrafficStats["recent"], window: [] as { time: number; direction: "out" | "in" }[] };
    private statsClock = 0;
    private minimap: HTMLCanvasElement | null = null;
    private minimapClock = 0;
    private pointer: Point | null = null;
    private keys = new Set<string>();
    private ready = false;
    private destroyed = false;
    private cleanups: (() => void)[] = [];

    constructor(private readonly callbacks: RendererCallbacks) { }

    public async mount(host: HTMLElement): Promise<void> {
        await this.app.init({
            background: 0x070a0f,
            resizeTo: host,
            antialias: true,
            resolution: Math.min(window.devicePixelRatio || 1, 2),
            autoDensity: true,
            powerPreference: "high-performance"
        });

        if (this.destroyed) {
            this.app.destroy(true);

            return;
        }

        host.appendChild(this.app.canvas);
        this.textures = createProceduralTextures();
        this.terrain = new TilingSprite({ texture: this.textures.ground, width: 8000, height: 8000 });
        this.terrain.anchor.set(0.5);
        this.terrain.tileScale.set(2.2, 2.2 * squash);

        this.packets = new ParticleContainer({ dynamicProperties: { position: true, vertex: true, color: true }, texture: this.textures.glow });
        this.packets.blendMode = "add";

        for (let index = 0; index < poolSize; index++) {
            const particle = new Particle({ texture: this.textures.glow, anchorX: 0.5, anchorY: 0.5, alpha: 0, scaleX: 0, scaleY: 0 });
            this.pool.push(particle);
            this.free.push(particle);
            this.packets.addParticle(particle);
        }

        this.groundGlows.blendMode = "add";
        this.entities.sortableChildren = true;

        this.world.addChild(
            this.terrain, this.frontierGround, this.districts, this.roads, this.groundGlows, this.highlights,
            this.entities, this.fog, this.packets, this.effects, this.ghost, this.labels, this.sourceLabels);

        this.app.stage.addChild(this.world, this.overlay);
        this.buildOverlay();
        this.fog.alpha = 0;
        this.centre();
        this.enableCamera(host);
        this.app.ticker.add(ticker => this.animate(ticker.deltaMS));
        this.ready = true;

        loadSpriteAtlas().then(atlas => {
            if (this.destroyed) {
                return;
            }

            this.atlas = atlas;

            if (this.lastMap) {
                this.render(this.lastMap, this.lastView);
            }
        });
    }

    public attachMinimap(canvas: HTMLCanvasElement | null): void {
        this.minimap = canvas;
    }

    public render(map: StudioMap, view: RendererView): void {
        this.lastMap = map;
        this.lastView = view;

        if (!this.ready) {
            return;
        }

        this.simulator.update(map);
        this.places.clear();
        this.places.set("hq", { x: 0, y: -30 });
        this.places.set("operator", { x: 0, y: (ringRadii[3] + 260) * squash });

        for (const building of map.buildings) {
            this.places.set(`building:${building.capability.key}`, { x: building.slot.x, y: building.slot.y - 20 });
        }

        for (const source of map.sources) {
            this.places.set(`source:${source.id}`, { x: source.x, y: source.y - 18 });
        }

        this.extent = Math.max(ringRadii[3] + 200, ...map.sources.map(source => source.radius + 160));
        this.drawDistricts();
        this.drawRoads(map);
        this.drawFog();
        this.rebuildEntities(map, view);
        this.fogTarget = map.fogged ? 0.62 : 0;
    }

    public showGhost(key: string, clientX: number, clientY: number, valid: (sector: Sector | "Centre") => boolean): void {
        const map = this.lastMap;

        if (!map) {
            return;
        }

        const world = this.toWorld(clientX, clientY);
        const radius = Math.hypot(world.x, world.y / squash);
        const angle = (Math.atan2(world.y / squash, world.x) * 180) / Math.PI;
        const sector: Sector | "Centre" = radius < ringRadii[1] * 0.6 ? "Centre" : this.sectorAt(angle);
        const ok = valid(sector);
        const target = key === "brain" ? { x: 0, y: 0 } : map.buildings.find(building => building.capability.key === key)?.slot;

        this.ghost.clear();

        if (!target) {
            return;
        }

        const color = ok ? 0x69f0ae : deniedColor;
        const size = key === "brain" ? hqFootprint : footprint;
        diamond(this.ghost, target.x, target.y, size).fill({ color, alpha: 0.18 }).stroke({ width: 2, color, alpha: 0.9 });
        this.ghost.moveTo(world.x, world.y).lineTo(target.x, target.y).stroke({ width: 2, color, alpha: 0.5 });
        diamond(this.ghost, world.x, world.y, 46).stroke({ width: 2, color, alpha: 0.8 });
    }

    public hideGhost(): void {
        this.ghost.clear();
    }

    public centreOn(point: Point): void {
        const scale = this.world.scale.x;
        this.world.position.set(this.app.screen.width / 2 - point.x * scale, this.app.screen.height / 2 - point.y * scale);
    }

    public destroy(): void {
        this.destroyed = true;
        this.cleanups.forEach(cleanup => cleanup());

        if (this.ready) {
            this.app.destroy(true, { children: true });
        }
    }

    // ---- the scene -------------------------------------------------------------------

    private buildOverlay(): void {
        const textures = this.textures!;
        this.vignette = new Sprite(textures.vignette);
        this.snow = new ParticleContainer({ dynamicProperties: { position: true, vertex: false, color: false }, texture: textures.flake });

        for (let index = 0; index < 420; index++) {
            const size = 0.15 + Math.random() * 0.35;
            const particle = new Particle({
                texture: textures.flake, x: Math.random() * 2000, y: Math.random() * 1200,
                scaleX: size, scaleY: size, alpha: 0.25 + Math.random() * 0.5, anchorX: 0.5, anchorY: 0.5
            });

            this.flakes.push({ particle, speed: 14 + size * 70, drift: (Math.random() - 0.3) * 18 });
            this.snow.addParticle(particle);
        }

        this.overlay.addChild(this.vignette, this.snow);
        this.overlay.eventMode = "none";
    }

    private drawDistricts(): void {
        const g = this.districts;
        g.clear();
        this.labels.removeChildren().forEach(child => child.destroy());

        const outer = ringRadii[3] + 110;
        g.ellipse(0, 0, outer, outer * squash).fill({ color: 0x0c1118, alpha: 0.55 });

        for (const sector of Object.keys(sectorArcs) as Sector[]) {
            const { start, end } = sectorArcs[sector];
            const points: number[] = [0, 0];

            for (let angle = start; angle <= end; angle += 2) {
                const p = iso(outer, angle);
                points.push(p.x, p.y);
            }

            g.poly(points).fill({ color: natureOf(sector).base, alpha: 0.075 });
            const edge = iso(outer, start);
            g.moveTo(0, 0).lineTo(edge.x, edge.y).stroke({ width: 3, color: natureOf(sector).glow, alpha: 0.16 });

            const tag = iso(outer + 36, (start + end) / 2);
            const step = { Data: "Recall", Decision: "Think", Direction: "Act" }[sector];
            this.labels.addChild(this.label(`${sector.toUpperCase()} DISTRICT`, tag.x, tag.y - 16, 17, natureOf(sector).glow, 0.95));
            this.labels.addChild(this.label(step.toUpperCase(), tag.x, tag.y + 6, 11, 0x9aa3b1, 0.8));
        }

        // A faint isometric survey grid over the base, the camera's ruler.
        const cell = 62;
        const span = outer + 40;

        for (let k = -span * 2; k <= span * 2; k += cell) {
            g.moveTo(k - span, -span * squash).lineTo(k + span, span * squash);
            g.moveTo(k + span, -span * squash).lineTo(k - span, span * squash);
        }

        g.stroke({ width: 1, color: 0x9fb4cc, alpha: 0.035 });

        const rings: [1 | 2 | 3, string][] = [[1, "CORE"], [2, "RELIABLE"], [3, "ENTERPRISE · CRITICAL"]];

        for (const [ring, name] of rings) {
            const radius = ringRadii[ring];
            g.ellipse(0, 0, radius, radius * squash).stroke({ width: 10, color: 0x0a0e14, alpha: 0.65 });
            g.ellipse(0, 0, radius, radius * squash).stroke({ width: 1.5, color: 0xb8c7ff, alpha: 0.18 });
            this.labels.addChild(this.label(name, 0, -radius * squash - 18, 11, 0x7d8796, 0.9));
        }

        const f = this.frontierGround;
        f.clear();
        f.ellipse(0, 0, this.extent, this.extent * squash).fill({ color: 0x0b1016, alpha: 0.5 });
        f.ellipse(0, 0, frontierBand.start - 70, (frontierBand.start - 70) * squash).stroke({ width: 2, color: 0x40c4ff, alpha: 0.08 });
    }

    private drawRoads(map: StudioMap): void {
        const g = this.roads;
        g.clear();

        // Supply lines: each built capability is wired to the HQ; each source to its building.
        for (const building of map.buildings.filter(each => each.present)) {
            const { x, y } = building.slot;
            const color = natureColors[building.capability.nature].glow;
            g.moveTo(0, 0).lineTo(x, y).stroke({ width: 9, color: 0x05080c, alpha: 0.7 });
            g.moveTo(0, 0).lineTo(x, y).stroke({ width: 2, color, alpha: 0.28 });
        }

        for (const source of map.sources) {
            const owner = source.ownerKey === "brain" || !this.places.has(`building:${source.ownerKey}`)
                ? { x: 0, y: 0 }
                : map.buildings.find(building => building.capability.key === source.ownerKey)!.slot;
            const color = source.nature === "Identity" ? 0xfff3e0 : natureColors[source.nature].glow;
            g.moveTo(owner.x, owner.y).lineTo(source.x, source.y).stroke({ width: 1.2, color, alpha: 0.13 });
        }
    }

    private drawFog(): void {
        const g = this.fog;
        g.clear();
        g.ellipse(0, 0, this.extent + 400, (this.extent + 400) * squash).fill({ color: 0x03050a });
        g.ellipse(0, 0, ringRadii[3] + 120, (ringRadii[3] + 120) * squash).cut();
    }

    private rebuildEntities(map: StudioMap, view: RendererView): void {
        const now = this.elapsed;
        this.entities.removeChildren().forEach(child => child.destroy({ children: true }));
        this.groundGlows.removeChildren().forEach(child => child.destroy());
        this.sourceLabels.removeChildren().forEach(child => child.destroy());
        this.views.clear();

        const present = new Set([map.hq, ...map.buildings].filter(each => each.present).map(each => each.capability.key));

        for (const building of [map.hq, ...map.buildings]) {
            const key = building.capability.key;
            const isNew = building.present && !this.previouslyPresent.has(key) && this.previouslyPresent.size + present.size > 1;
            const view_ = this.addBuilding(building, view, key === "brain");
            view_.bornAt = isNew ? now : -10000;

            if (isNew) {
                this.burst(key === "brain" ? { x: 0, y: 0 } : building.slot, natureColors[building.capability.nature].glow, 26, 160);
            }
        }

        for (const key of this.previouslyPresent) {
            if (!present.has(key)) {
                const building = [map.hq, ...map.buildings].find(each => each.capability.key === key);

                if (building) {
                    this.burst(key === "brain" ? { x: 0, y: 0 } : building.slot, 0xb8c7ff, 30, 200);
                }
            }
        }

        this.previouslyPresent = present;

        for (const source of map.sources) {
            this.addSource(source);
        }
    }

    private addBuilding(building: Building, view: RendererView, isHq: boolean): BuildingView {
        const { capability, present } = building;
        const key = capability.key;
        const position = isHq ? { x: 0, y: 0 } : building.slot;
        const color = isHq ? 0xfff3e0 : natureColors[capability.nature].glow;
        const root = new Container();
        root.position.set(position.x, position.y);
        root.zIndex = position.y;

        const body = new Container();
        root.addChild(body);

        const art = this.atlas.get(key);
        const size = isHq ? hqFootprint : footprint;
        let emissive: Sprite | null = null;

        if (art && (art.active || art.dormant)) {
            const texture = (present ? art.active ?? art.dormant : art.dormant ?? art.active) as Texture;
            const sprite = new Sprite(texture);
            sprite.anchor.set(0.5, spriteFrame.plateCentreY / spriteFrame.size);
            sprite.scale.set(size / spriteFrame.plateWidth);
            body.addChild(sprite);

            if (present) {
                emissive = new Sprite(texture);
                emissive.anchor.copyFrom(sprite.anchor);
                emissive.scale.copyFrom(sprite.scale);
                emissive.blendMode = "add";
                emissive.alpha = 0;

                if (!art.active) {
                    emissive.tint = color;
                }

                body.addChild(emissive);
            }
        } else {
            const placeholder = isHq ? drawHeadquarters(present).art : drawBuilding(key, capability.nature, present);
            placeholder.scale.set(isHq ? 2 : 1.45);
            body.addChild(placeholder);
        }

        if (!present) {
            body.alpha = this.lastView.placingKey === key ? 0.75 : 0.32;
            const plate = new Graphics();
            diamond(plate, 0, 0, size).stroke({ width: 1.5, color, alpha: 0.35 });
            root.addChildAt(plate, 0);
        }

        let glow: Sprite | null = null;

        if (present && this.textures) {
            glow = new Sprite(this.textures.glow);
            glow.anchor.set(0.5);
            glow.tint = color;
            glow.position.set(position.x, position.y - size * 0.1);
            glow.width = size * (isHq ? 2.4 : 2.1);
            glow.height = size * (isHq ? 1.4 : 1.15);
            glow.alpha = 0.35;
            this.groundGlows.addChild(glow);
        }

        if (view.selectedKey === key) {
            const ring = new Graphics();
            diamond(ring, 0, 0, size * 1.12).stroke({ width: 2.5, color: 0xffffff, alpha: 0.9 });
            diamond(ring, 0, 0, size * 1.22).stroke({ width: 1, color, alpha: 0.7 });
            root.addChildAt(ring, 0);
        }

        const issues = building.issues.length + building.companions.reduce((count, companion) => count + companion.issues.length, 0);

        if (issues > 0) {
            const badge = new Graphics().circle(0, 0, 9).fill({ color: 0xd50000 }).stroke({ width: 2, color: 0xffffff });
            badge.position.set(size * 0.3, -size * 0.75);
            root.addChild(badge);
        }

        if (present || isHq || view.placingKey === key) {
            const title = isHq && !present ? "EMPTY SEED · drop a brain here" : capability.building;
            root.addChild(this.label(title, 0, size * 0.28, isHq ? 14 : 12, present ? 0xe7edf5 : 0x8d97a5, present ? 1 : 0.8));
        }

        root.eventMode = "static";
        root.cursor = "pointer";
        root.hitArea = { contains: (x: number, y: number) => Math.abs(x) / (size / 2) + Math.abs(y + size * 0.25) / (size * 0.55) <= 1 };
        root.on("pointertap", event => {
            event.stopPropagation();
            this.callbacks.onBuildingTap(key);
        });
        root.on("pointerover", () => { if (!present) { body.alpha = 0.6; } });
        root.on("pointerout", () => { if (!present) { body.alpha = this.lastView.placingKey === key ? 0.75 : 0.32; } });

        this.entities.addChild(root);
        const result: BuildingView = { key, nature: capability.nature, root, body, emissive, glow, present, bornAt: -10000, flash: 0 };
        this.views.set(key, result);

        return result;
    }

    private addSource(source: PlacedSource): void {
        const root = new Container();
        root.position.set(source.x, source.y);
        root.zIndex = source.y;
        const color = source.nature === "Identity" ? 0xfff3e0 : natureColors[source.nature].glow;
        const g = new Graphics();

        switch (source.kind) {
            case "agent": {
                const brain = this.atlas.get("brain");

                diamond(g, 0, 0, 150).fill({ color: 0x0d141c, alpha: 0.9 }).stroke({ width: 2, color: 0x40c4ff, alpha: 0.6 });
                root.addChild(g);

                if (brain?.active) {
                    const sprite = new Sprite(brain.active);
                    sprite.anchor.set(0.5, spriteFrame.plateCentreY / spriteFrame.size);
                    sprite.scale.set(118 / spriteFrame.plateWidth);
                    root.addChild(sprite);
                } else {
                    const hq = drawHeadquarters(true).art;
                    hq.scale.set(0.8);
                    root.addChild(hq);
                }

                if (source.agentIndex !== undefined) {
                    root.eventMode = "static";
                    root.cursor = "pointer";
                    let last = 0;
                    root.on("pointertap", event => {
                        event.stopPropagation();
                        const now = performance.now();

                        if (now - last < 350) {
                            this.callbacks.onOpenAgent(source.agentIndex!);
                        }

                        last = now;
                    });
                }

                break;
            }
            case "model":
                diamond(g, 0, 0, 70).fill({ color: 0x141a22 }).stroke({ width: 1.5, color, alpha: 0.6 });
                g.poly([-12, 0, -8, -120, 8, -120, 12, 0, 0, 6]).fill({ color: 0x2b3038 });
                g.poly([0, 6, 12, 0, 8, -120, 0, -116]).fill({ color: 0x3a414c });
                g.rect(-3, -112, 6, 96).fill({ color, alpha: 0.85 });
                g.circle(0, -128, 9).fill({ color });
                root.addChild(g);
                break;
            case "mcp":
                diamond(g, 0, 0, 64).fill({ color: 0x111820 }).stroke({ width: 1.5, color, alpha: 0.6 });
                g.poly([-14, 0, -4, -62, 4, -62, 14, 0]).stroke({ width: 3, color: 0x3a414c });
                g.moveTo(-10, -20).lineTo(10, -40).moveTo(10, -20).lineTo(-10, -40).stroke({ width: 2, color: 0x2b3038 });
                g.ellipse(0, -66, 18, 8).fill({ color: 0x3a414c }).stroke({ width: 2, color, alpha: 0.9 });
                g.circle(0, -66, 4).fill({ color });
                root.addChild(g);
                break;
            case "sink":
                diamond(g, 0, 0, 54).fill({ color: 0x111820 }).stroke({ width: 1.5, color, alpha: 0.5 });
                g.rect(-5, -46, 10, 46).fill({ color: 0x2b3038 });
                g.circle(0, -50, 7).fill({ color });
                root.addChild(g);
                break;
            default: {
                // Data deposits: folders and files to recall from, as crystal fields.
                diamond(g, 0, 0, 84).fill({ color: 0x14100a, alpha: 0.9 }).stroke({ width: 1.5, color, alpha: 0.45 });
                const shards: [number, number, number][] = [[-16, 4, 34], [6, -4, 46], [22, 6, 26], [-4, 12, 22]];

                for (const [x, y, h] of shards) {
                    g.poly([x - 7, y, x, y - h, x + 7, y, x, y + 4]).fill({ color: 0x5c3608 });
                    g.poly([x, y - h, x + 7, y, x, y + 4]).fill({ color });
                }

                root.addChild(g);
            }
        }

        if (this.textures) {
            const glow = new Sprite(this.textures.glow);
            glow.anchor.set(0.5);
            glow.tint = color;
            glow.position.set(source.x, source.y - 10);
            glow.width = source.kind === "agent" ? 230 : 130;
            glow.height = source.kind === "agent" ? 130 : 80;
            glow.alpha = 0.28;
            this.groundGlows.addChild(glow);
        }

        this.entities.addChild(root);

        const label = new BitmapText({ text: source.label, style: { fontFamily: "system-ui, sans-serif", fontSize: 12, fill: 0xdfe6ee } });
        label.anchor.set(0.5, 0);
        label.position.set(source.x, source.y + (source.kind === "agent" ? 40 : 24));
        label.alpha = 0.85;
        this.sourceLabels.addChild(label);
    }

    private label(text: string, x: number, y: number, size: number, fill: number, alpha = 1): Text {
        const label = new Text({
            text,
            style: {
                fontFamily: "system-ui, sans-serif", fontSize: size, fill, fontWeight: "700", letterSpacing: 0.6,
                dropShadow: { color: 0x000000, alpha: 0.9, blur: 3, distance: 0, angle: 0 }
            },
            resolution: 2
        });

        label.anchor.set(0.5, 0);
        label.position.set(x, y);
        label.alpha = alpha;

        return label;
    }

    // ---- the run ---------------------------------------------------------------------

    private launch(event: TrafficEvent): void {
        const from = this.places.get(event.from);
        const to = this.places.get(event.to);

        this.count(event);

        if (!from || !to) {
            return;
        }

        const color = event.denied ? deniedColor : event.held ? approvalColor
            : event.nature === "Identity" ? 0xfff3e0 : natureColors[event.nature].glow;

        if (event.from === event.to) {
            this.arrive(event, to, color);

            return;
        }

        const distance = Math.hypot(to.x - from.x, to.y - from.y);
        const control = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - Math.min(260, distance * 0.28) };
        const trail: Particle[] = [];

        for (let index = 0; index < 6; index++) {
            const particle = this.take();

            if (!particle) {
                break;
            }

            particle.tint = color;
            trail.push(particle);
        }

        if (trail.length === 0) {
            return;
        }

        this.flights.push({ from, to, control, t: 0, duration: Math.max(380, (distance / packetSpeed) * 1000), color, event, trail });
    }

    private arrive(event: TrafficEvent, at: Point, color: number): void {
        const target = event.to.startsWith("building:") ? event.to.slice(9) : event.to === "hq" ? "brain" : null;
        const view = target ? this.views.get(target) : undefined;

        if (view) {
            view.flash = 1;
        }

        if (event.denied) {
            this.burst(at, deniedColor, 22, 180);
            this.shockwave(at, deniedColor);
        } else if (event.held) {
            this.padlock(at);
        } else {
            this.burst(at, color, 5, 60);
        }
    }

    private take(): Particle | null {
        return this.free.pop() ?? null;
    }

    private release(particle: Particle): void {
        particle.alpha = 0;
        particle.scaleX = 0;
        particle.scaleY = 0;
        this.free.push(particle);
    }

    private burst(at: Point, color: number, count: number, speed: number): void {
        for (let index = 0; index < count; index++) {
            const particle = this.take();

            if (!particle) {
                return;
            }

            const angle = Math.random() * Math.PI * 2;
            const velocity = speed * (0.4 + Math.random() * 0.6);
            particle.x = at.x;
            particle.y = at.y;
            particle.tint = color;
            const max = 450 + Math.random() * 350;
            this.sparks.push({ particle, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity * squash - 40, life: max, max, size: 0.12 + Math.random() * 0.12 });
        }
    }

    private shockwave(at: Point, color: number): void {
        const ring = new Graphics().ellipse(0, 0, 30, 30 * squash).stroke({ width: 3, color });
        ring.position.set(at.x, at.y + 18);
        ring.blendMode = "add";
        this.effects.addChild(ring);
        this.markers.push({ graphic: ring, life: 600, max: 600 });
    }

    private padlock(at: Point): void {
        const lock = new Graphics();
        lock.roundRect(-14, -12, 28, 22, 4).fill({ color: approvalColor });
        lock.arc(0, -12, 9, Math.PI, 0).stroke({ width: 4, color: approvalColor });
        lock.circle(0, -2, 3).fill({ color: 0x3a2a00 });
        lock.position.set(at.x, at.y - 70);
        this.effects.addChild(lock);
        this.markers.push({ graphic: lock, life: 2200, max: 2200 });
    }

    private count(event: TrafficEvent): void {
        const now = this.elapsed;
        this.stats.total++;

        if (event.denied) {
            this.stats.denied++;
        }

        this.stats.window.push({ time: now, direction: event.direction });
        this.stats.recent.unshift({ time: Date.now(), kind: event.kind, label: event.label, direction: event.direction, denied: event.denied });
        this.stats.recent.length = Math.min(this.stats.recent.length, 60);
    }

    // ---- the frame -------------------------------------------------------------------

    private animate(deltaMS: number): void {
        const dt = Math.min(deltaMS, 50);
        this.elapsed += dt;
        const seconds = this.elapsed / 1000;
        const pulse = (Math.sin(this.elapsed / 650) + 1) / 2;

        if (this.lastView.simulate && !this.lastMap?.fogged) {
            for (const event of this.simulator.tick(dt)) {
                this.launch(event);
            }
        } else if (this.lastView.simulate) {
            this.simulator.tick(dt).forEach(event => this.count(event));
        }

        for (const view of this.views.values()) {
            const age = this.elapsed - view.bornAt;

            if (age < 900) {
                const t = Math.max(0, age / 900);
                view.body.scale.set(1, Math.max(0.05, easeOutBack(t)));
                view.body.alpha = Math.min(1, t * 2.2);
            } else if (view.present && view.body.scale.y !== 1) {
                view.body.scale.set(1, 1);
                view.body.alpha = 1;
            }

            view.flash = Math.max(0, view.flash - dt / 420);

            if (view.emissive) {
                const breathing = 0.08 + 0.1 * ((Math.sin(seconds * 1.6 + view.root.x * 0.01) + 1) / 2);
                view.emissive.alpha = breathing + view.flash * 0.55;
            }

            if (view.glow) {
                view.glow.alpha = 0.26 + 0.12 * pulse + view.flash * 0.4;
            }
        }

        this.flyPackets(dt);
        this.flySparks(dt);

        for (const marker of [...this.markers]) {
            marker.life -= dt;
            const t = 1 - marker.life / marker.max;

            if (marker.graphic instanceof Graphics && marker.max === 600) {
                marker.graphic.scale.set(1 + t * 3);
            } else {
                marker.graphic.y -= dt * 0.01;
            }

            marker.graphic.alpha = Math.max(0, 1 - t * t);

            if (marker.life <= 0) {
                marker.graphic.destroy();
                this.markers.splice(this.markers.indexOf(marker), 1);
            }
        }

        this.fog.alpha += (this.fogTarget - this.fog.alpha) * Math.min(1, dt / 220);
        this.sourceLabels.visible = this.world.scale.x > 0.42;

        this.highlights.clear();
        const placing = this.lastView.placingKey && this.lastMap
            ? (this.lastView.placingKey === "brain" ? { x: 0, y: 0 } : this.lastMap.buildings.find(b => b.capability.key === this.lastView.placingKey)?.slot)
            : null;

        if (placing) {
            const size = this.lastView.placingKey === "brain" ? hqFootprint : footprint;
            diamond(this.highlights, placing.x, placing.y, size * (1.05 + pulse * 0.12)).stroke({ width: 3, color: 0x69f0ae, alpha: 0.5 + pulse * 0.5 });
            diamond(this.highlights, placing.x, placing.y, size).fill({ color: 0x69f0ae, alpha: 0.1 + pulse * 0.1 });
        }

        this.moveCamera(dt);
        this.fallSnow(dt);
        this.reportStats(dt);
        this.drawMinimap(dt);
    }

    private flyPackets(dt: number): void {
        const zoom = Math.max(1, Math.min(3, 0.7 / this.world.scale.x));

        for (const flight of [...this.flights]) {
            flight.t += dt / flight.duration;
            const done = flight.t >= 1;

            flight.trail.forEach((particle, index) => {
                const t = Math.max(0, Math.min(1, flight.t - index * 0.022));
                const u = 1 - t;
                particle.x = u * u * flight.from.x + 2 * u * t * flight.control.x + t * t * flight.to.x;
                particle.y = u * u * flight.from.y + 2 * u * t * flight.control.y + t * t * flight.to.y;
                const scale = (index === 0 ? 0.34 : 0.26 - index * 0.03) * zoom;
                particle.scaleX = scale;
                particle.scaleY = scale;
                particle.alpha = index === 0 ? 1 : 0.75 - index * 0.11;
            });

            if (done) {
                flight.trail.forEach(particle => this.release(particle));
                this.flights.splice(this.flights.indexOf(flight), 1);
                this.arrive(flight.event, flight.to, flight.color);
            }
        }
    }

    private flySparks(dt: number): void {
        for (let index = this.sparks.length - 1; index >= 0; index--) {
            const spark = this.sparks[index];
            spark.life -= dt;
            const t = spark.life / spark.max;
            spark.particle.x += (spark.vx * dt) / 1000;
            spark.particle.y += (spark.vy * dt) / 1000;
            spark.vy += dt * 0.12;
            spark.particle.alpha = Math.max(0, t);
            spark.particle.scaleX = spark.size * (0.5 + t);
            spark.particle.scaleY = spark.size * (0.5 + t);

            if (spark.life <= 0) {
                this.release(spark.particle);
                this.sparks.splice(index, 1);
            }
        }
    }

    private fallSnow(dt: number): void {
        const width = this.app.screen.width;
        const height = this.app.screen.height;

        if (this.vignette) {
            this.vignette.width = width;
            this.vignette.height = height;
        }

        for (const flake of this.flakes) {
            flake.particle.y += (flake.speed * dt) / 1000;
            flake.particle.x += (flake.drift * dt) / 1000 + Math.sin(this.elapsed / 900 + flake.speed) * 0.08;

            if (flake.particle.y > height + 10) {
                flake.particle.y = -10;
                flake.particle.x = Math.random() * width;
            }

            if (flake.particle.x > width + 10) {
                flake.particle.x = -10;
            }
        }
    }

    private reportStats(dt: number): void {
        this.statsClock += dt;

        if (this.statsClock < 500) {
            return;
        }

        this.statsClock = 0;
        const since = this.elapsed - 3000;
        this.stats.window = this.stats.window.filter(entry => entry.time >= since);
        const outbound = this.stats.window.filter(entry => entry.direction === "out").length / 3;
        const inbound = this.stats.window.filter(entry => entry.direction === "in").length / 3;

        this.callbacks.onTraffic({
            simulated: true,
            outboundPerSecond: outbound,
            inboundPerSecond: inbound,
            total: this.stats.total,
            denied: this.stats.denied,
            recent: this.stats.recent.slice(0, 40)
        });
    }

    private drawMinimap(dt: number): void {
        this.minimapClock += dt;

        if (!this.minimap || !this.lastMap || this.minimapClock < 120) {
            return;
        }

        this.minimapClock = 0;
        const canvas = this.minimap;
        const context = canvas.getContext("2d");

        if (!context) {
            return;
        }

        const { width, height } = canvas;
        const scale = Math.min(width / (this.extent * 2.1), height / (this.extent * 2.1 * squash));
        const cx = width / 2, cy = height / 2;
        context.clearRect(0, 0, width, height);
        context.fillStyle = "rgba(6,9,14,0.92)";
        context.fillRect(0, 0, width, height);

        context.strokeStyle = "rgba(184,199,255,0.25)";
        for (const ring of [1, 2, 3] as const) {
            context.beginPath();
            context.ellipse(cx, cy, ringRadii[ring] * scale, ringRadii[ring] * squash * scale, 0, 0, Math.PI * 2);
            context.stroke();
        }

        const dot = (x: number, y: number, color: string, size: number) => {
            context.fillStyle = color;
            context.fillRect(cx + x * scale - size / 2, cy + y * scale - size / 2, size, size);
        };

        for (const source of this.lastMap.sources) {
            dot(source.x, source.y, source.kind === "agent" ? "#40C4FF" : source.nature === "Identity" ? "#FFF3E0" : natureColors[source.nature].css, source.kind === "agent" ? 3 : 2);
        }

        for (const building of this.lastMap.buildings.filter(each => each.present)) {
            dot(building.slot.x, building.slot.y, natureColors[building.capability.nature].css, 4);
        }

        if (this.lastMap.hq.present) {
            dot(0, 0, "#FFF3E0", 6);
        }

        context.fillStyle = "rgba(255,255,255,0.9)";
        for (const flight of this.flights) {
            const t = flight.t;
            const u = 1 - t;
            const x = u * u * flight.from.x + 2 * u * t * flight.control.x + t * t * flight.to.x;
            const y = u * u * flight.from.y + 2 * u * t * flight.control.y + t * t * flight.to.y;
            context.fillRect(cx + x * scale, cy + y * scale, 1.5, 1.5);
        }

        const topLeft = this.toWorldFromScreen(0, 0);
        const bottomRight = this.toWorldFromScreen(this.app.screen.width, this.app.screen.height);
        context.strokeStyle = "rgba(105,240,174,0.9)";
        context.lineWidth = 1.5;
        context.strokeRect(cx + topLeft.x * scale, cy + topLeft.y * scale, (bottomRight.x - topLeft.x) * scale, (bottomRight.y - topLeft.y) * scale);
    }

    public minimapToWorld(canvas: HTMLCanvasElement, offsetX: number, offsetY: number): Point {
        const scale = Math.min(canvas.width / (this.extent * 2.1), canvas.height / (this.extent * 2.1 * squash));
        const ratioX = canvas.width / canvas.clientWidth;
        const ratioY = canvas.height / canvas.clientHeight;

        return { x: (offsetX * ratioX - canvas.width / 2) / scale, y: (offsetY * ratioY - canvas.height / 2) / scale };
    }

    // ---- the camera ------------------------------------------------------------------

    private sectorAt(angleDegrees: number): Sector {
        const angle = ((angleDegrees % 360) + 360) % 360;

        if (angle >= sectorArcs.Data.start && angle < sectorArcs.Data.end) {
            return "Data";
        }

        return angle >= sectorArcs.Direction.start && angle < sectorArcs.Direction.end ? "Direction" : "Decision";
    }

    private toWorld(clientX: number, clientY: number): Point {
        const rect = this.app.canvas.getBoundingClientRect();

        return this.toWorldFromScreen(clientX - rect.left, clientY - rect.top);
    }

    private toWorldFromScreen(x: number, y: number): Point {
        return { x: (x - this.world.x) / this.world.scale.x, y: (y - this.world.y) / this.world.scale.y };
    }

    private centre(): void {
        const fit = Math.min(
            this.app.screen.width / ((ringRadii[3] + 160) * 2),
            this.app.screen.height / ((ringRadii[3] + 160) * 2 * squash + 160));
        this.world.scale.set(Math.max(0.2, Math.min(1.4, fit)));
        this.centreOn({ x: 0, y: -30 });
    }

    private moveCamera(dt: number): void {
        let dx = 0, dy = 0;
        const speed = (dt / 1000) * 900;

        if (this.keys.has("arrowleft") || this.keys.has("a")) { dx += speed; }
        if (this.keys.has("arrowright") || this.keys.has("d")) { dx -= speed; }
        if (this.keys.has("arrowup") || this.keys.has("w")) { dy += speed; }
        if (this.keys.has("arrowdown") || this.keys.has("s")) { dy -= speed; }

        if (this.pointer) {
            const edge = 18;
            const { width, height } = this.app.screen;

            if (this.pointer.x < edge) { dx += speed * 0.7; }
            if (this.pointer.x > width - edge) { dx -= speed * 0.7; }
            if (this.pointer.y < edge) { dy += speed * 0.7; }
            if (this.pointer.y > height - edge) { dy -= speed * 0.7; }
        }

        if (dx || dy) {
            this.world.position.set(this.world.x + dx, this.world.y + dy);
        }

        this.clampCamera();
        this.terrain!.tilePosition.set(0, 0);
    }

    private clampCamera(): void {
        const scale = this.world.scale.x;
        const limitX = this.extent * scale;
        const limitY = this.extent * squash * scale + 120;
        const cx = this.app.screen.width / 2, cy = this.app.screen.height / 2;
        this.world.x = Math.max(cx - limitX, Math.min(cx + limitX, this.world.x));
        this.world.y = Math.max(cy - limitY, Math.min(cy + limitY, this.world.y));
    }

    private enableCamera(host: HTMLElement): void {
        const stage = this.app.stage;
        stage.eventMode = "static";
        stage.hitArea = this.app.screen;
        let dragging: Point | null = null;

        stage.on("pointerdown", event => { dragging = { x: event.global.x - this.world.x, y: event.global.y - this.world.y }; });
        stage.on("pointerup", () => { dragging = null; });
        stage.on("pointerupoutside", () => { dragging = null; });
        stage.on("pointermove", event => {
            if (dragging) {
                this.world.position.set(event.global.x - dragging.x, event.global.y - dragging.y);
            }
        });

        const onWheel = (event: WheelEvent) => {
            event.preventDefault();
            const rect = host.getBoundingClientRect();
            const pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
            const before = this.toWorldFromScreen(pointer.x, pointer.y);
            const scale = Math.max(0.12, Math.min(2.2, this.world.scale.x * (event.deltaY < 0 ? 1.12 : 0.89)));
            this.world.scale.set(scale);
            this.world.position.set(pointer.x - before.x * scale, pointer.y - before.y * scale);
        };

        const onMove = (event: PointerEvent) => {
            const rect = host.getBoundingClientRect();
            this.pointer = event.buttons === 0 ? { x: event.clientX - rect.left, y: event.clientY - rect.top } : null;
        };

        const onLeave = () => { this.pointer = null; };
        const typing = (target: EventTarget | null) =>
            target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || !!target.closest(".monaco-editor"));
        const onKeyDown = (event: KeyboardEvent) => {
            if (!typing(event.target)) {
                this.keys.add(event.key.toLowerCase());

                if (event.key === "Home") {
                    this.centre();
                }
            }
        };
        const onKeyUp = (event: KeyboardEvent) => { this.keys.delete(event.key.toLowerCase()); };
        const onBlur = () => this.keys.clear();

        host.addEventListener("wheel", onWheel, { passive: false });
        host.addEventListener("pointermove", onMove);
        host.addEventListener("pointerleave", onLeave);
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        window.addEventListener("blur", onBlur);

        this.cleanups.push(() => {
            host.removeEventListener("wheel", onWheel);
            host.removeEventListener("pointermove", onMove);
            host.removeEventListener("pointerleave", onLeave);
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            window.removeEventListener("blur", onBlur);
        });
    }
}

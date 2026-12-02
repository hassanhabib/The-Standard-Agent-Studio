// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { Application, BitmapText, Container, type FederatedPointerEvent, Graphics, Particle, ParticleContainer, Sprite, Text, TilingSprite, type Texture } from "pixi.js";
import type { Nature } from "../../models/capabilities/nature";
import type { PlacedSource } from "../../models/frontiers/source";
import { homeBand, ringRadii, sectorArcs, type Sector } from "../../models/layouts/polarLayout";
import type { Building, StudioMap } from "../../models/studios/studioMap";
import { drawBuilding, drawHeadquarters } from "./buildingArt";
import { natureColors } from "./palette";
import { createProceduralTextures, type ProceduralTextures } from "./proceduralTextures";
import { facingOf, loadSpriteAtlas, loadUnitArt, standOnPlate, type SpriteAtlas, type UnitArt } from "./spriteAtlas";
import { TrafficSimulator, type TrafficEvent, type TrafficStats } from "./traffic";

export interface RendererCallbacks {
    onBuildingTap: (key: string) => void;
    onOpenAgent: (index: number) => void;
    onTraffic: (stats: TrafficStats) => void;
    onSourceTap: (id: string) => void;
    onMove: (place: string, point: { x: number; y: number }) => void;
}

export interface RendererView {
    selectedKey: string | null;
    placingKey: string | null;
    selectedSource: string | null;
    simulate: boolean;
    live: boolean;
}

const squash = 0.55;
const footprint = 124;
const hqFootprint = 290;
const deniedColor = 0xff1744;
const approvalColor = 0xe040fb;
const packetSpeed = 620;
const squadSpeed = 150;
const squadScale = 0.34;
const maxSquads = 12;
const patrolCount = 4;
const poolSize = 6000;
const buildDuration = 1800;
const sinkDuration = 800;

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
    size: number;
    color: number;
    build: Construction | null;
}

// A building going up the way an RTS raises one: the foundation is laid, scaffolding climbs,
// the structure is revealed bottom to top behind a scan line, and a progress bar fills above.
interface Construction {
    mask: Graphics;
    rig: Graphics;
    top: number;
    bottom: number;
    dust: number;
}

interface Sinking {
    sprite: Sprite;
    life: number;
    baseY: number;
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
    head: Sprite | null;
}

// A squad sent out on a call: it walks from where the call left to the place it serves, stands
// there a moment, and walks home. A patrol walks the walls for as long as the map is open.
interface Squad {
    sprite: Sprite;
    from: Point;
    to: Point;
    t: number;
    duration: number;
    phase: "out" | "wait" | "back";
    wait: number;
}

interface Patrol {
    sprite: Sprite;
    angle: number;
    speed: number;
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
    private readonly ghost = new Container();
    private readonly ghostPlate = new Graphics();
    private ghostSprite: Sprite | null = null;
    private ghostState: { key: string; cursor: Point; target: Point; ok: boolean; visible: boolean; at: Point | null; snapped: number } | null = null;
    private constructions = new Map<string, number>();
    private sinking: Sinking[] = [];
    private shake = 0;
    private drawnOnce = false;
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
    private units: UnitArt = { squad: [] };
    private squads: Squad[] = [];
    private patrols: Patrol[] = [];
    private pool: Particle[] = [];
    private free: Particle[] = [];
    private flakes: { particle: Particle; speed: number; drift: number }[] = [];
    private readonly simulator = new TrafficSimulator();
    private lastMap: StudioMap | null = null;
    private lastView: RendererView = { selectedKey: null, placingKey: null, selectedSource: null, simulate: true, live: false };
    private liveQueue: TrafficEvent[] = [];
    private liveClock = 0;
    private previousSources = new Map<string, { x: number; y: number; ownerKey: string }>();
    private placeGlows = new Map<string, Sprite>();
    private placeLabels = new Map<string, Container>();
    private glides: { root: Container; extras: Container[]; from: Point; to: Point; life: number }[] = [];
    private moving: { place: string; root: Container; movable: boolean; tap: () => void; start: Point; offset: Point; moved: boolean; size: number } | null = null;
    private fogTarget = 0;
    private elapsed = 0;
    private extent = ringRadii[3] + 200;
    private wall: number = homeBand.wall;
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
        this.terrain.eventMode = "none";

        this.packets = new ParticleContainer({ dynamicProperties: { position: true, vertex: true, color: true }, texture: this.textures.glow });
        this.packets.blendMode = "add";
        this.packets.eventMode = "none";

        for (let index = 0; index < poolSize; index++) {
            const particle = new Particle({ texture: this.textures.glow, anchorX: 0.5, anchorY: 0.5, alpha: 0, scaleX: 0, scaleY: 0 });
            this.pool.push(particle);
            this.free.push(particle);
            this.packets.addParticle(particle);
        }

        this.groundGlows.blendMode = "add";
        this.ghost.addChild(this.ghostPlate);

        // Only the entities take the pointer. Every other layer is scenery; left hit-testable,
        // the fog over the frontier or a district's name would swallow a click meant for a depot.
        for (const layer of [this.frontierGround, this.districts, this.roads, this.groundGlows, this.highlights, this.fog, this.effects, this.ghost, this.labels, this.sourceLabels]) {
            layer.eventMode = "none";
        }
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

        loadUnitArt().then(units => {
            if (!this.destroyed) {
                this.units = units;
                this.raisePatrols();
            }
        });
    }

    // Real frames, drawn in the order the host streamed them; a burst is spaced out so each
    // decision can be seen leaving, never reordered and never dropped.
    public pushLive(events: TrafficEvent[]): void {
        this.liveQueue.push(...events);
    }

    public attachMinimap(canvas: HTMLCanvasElement | null): void {
        this.minimap = canvas;
    }

    public render(map: StudioMap, view: RendererView): void {
        // Going live starts the count over, so nothing simulated is ever shown beside a real run.
        if (view.live !== this.lastView.live) {
            this.stats = { out: 0, in: 0, total: 0, denied: 0, recent: [], window: [] };
        }

        this.lastMap = map;
        this.lastView = view;

        if (!this.ready) {
            return;
        }

        this.simulator.update(map);
        this.places.clear();
        this.places.set("hq", { x: 0, y: -30 });
        // The walls stand past whatever lives on this machine; the base grows as that does.
        this.wall = Math.max(homeBand.wall, ...map.sources.filter(source => source.home).map(source => source.radius + homeBand.margin));
        this.places.set("operator", { x: 0, y: (this.wall + 130) * squash });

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
        const building = key === "brain" ? map.hq : map.buildings.find(each => each.capability.key === key);
        // Another copy of a building that already stands (a second depot) is placed where the
        // cursor is, in its district; only a first one is pulled onto its slot.
        const another = !!building?.present && key !== "brain";
        const target = key === "brain" ? { x: 0, y: 0 } : another ? world : building?.slot;

        if (!building || !target) {
            return;
        }

        // Forgiving placement: anywhere near the slot snaps to it, the way a good RTS pulls a
        // building onto the grid; otherwise the district under the cursor decides.
        const size = key === "brain" ? hqFootprint : footprint;
        const near = !another && Math.hypot(world.x - target.x, (world.y - target.y) / squash) < size * 1.15;
        const home: Sector | "Centre" = key === "brain" ? "Centre" : building.capability.nature as Sector;
        const sector: Sector | "Centre" = near ? home : radius < ringRadii[1] * 0.8 ? "Centre" : this.sectorAt(angle);
        const ok = valid(sector);

        if (this.ghostState?.key !== key) {
            this.ghostSprite?.destroy();
            this.ghostSprite = null;
            const art = this.atlas.get(key);
            const texture = art?.active ?? art?.dormant;

            if (texture) {
                this.ghostSprite = new Sprite(texture);
                standOnPlate(this.ghostSprite, size);
                this.ghost.addChild(this.ghostSprite);
            }

            this.ghostState = { key, cursor: world, target, ok, visible: true, at: null, snapped: 0 };
        }

        Object.assign(this.ghostState!, { cursor: world, target, ok, visible: true });
    }

    public hideGhost(): void {
        if (this.ghostState) {
            this.ghostState.visible = false;
        }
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

        const outer = this.wall;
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
        // The walls: everything inside lives on this machine; everything beyond is reached over
        // the network.
        g.ellipse(0, 0, this.wall, this.wall * squash).stroke({ width: 12, color: 0x05080d, alpha: 0.8 });
        g.ellipse(0, 0, this.wall, this.wall * squash).stroke({ width: 2, color: 0xb8c7ff, alpha: 0.3 });
        g.ellipse(0, 0, this.wall + 8, (this.wall + 8) * squash).stroke({ width: 1, color: 0x40c4ff, alpha: 0.12 });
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
        g.ellipse(0, 0, this.wall + 10, (this.wall + 10) * squash).cut();
    }

    private rebuildEntities(map: StudioMap, view: RendererView): void {
        const now = this.elapsed;
        // The squads out walking are not part of the base; they keep walking through a rebuild.
        const walkers = [...this.squads, ...this.patrols].map(walker => walker.sprite);
        walkers.forEach(walker => this.entities.removeChild(walker));
        this.entities.removeChildren().forEach(child => child.destroy({ children: true }));

        if (walkers.length > 0) {
            this.entities.addChild(...walkers);
        }

        this.groundGlows.removeChildren().forEach(child => child.destroy());
        this.sourceLabels.removeChildren().forEach(child => child.destroy());
        this.views.clear();
        this.placeGlows.clear();
        this.placeLabels.clear();

        const present = new Set([map.hq, ...map.buildings].filter(each => each.present).map(each => each.capability.key));
        const first = !this.drawnOnce;
        this.drawnOnce = true;
        // A whole base arriving at once (a scenario, a file) rises from the HQ outward, one
        // building after another, rather than all in the same instant.
        const arriving = [map.hq, ...map.buildings]
            .filter(each => each.present && !this.previouslyPresent.has(each.capability.key))
            .sort((a, b) => Math.hypot(a.slot.x, a.slot.y) - Math.hypot(b.slot.x, b.slot.y))
            .map(each => each.capability.key);

        for (const building of [map.hq, ...map.buildings]) {
            const key = building.capability.key;
            const order = arriving.indexOf(key);
            const isNew = !first && order >= 0;
            const view_ = this.addBuilding(building, view, key === "brain");

            if (isNew) {
                this.constructions.set(key, now + order * 140);

                if (order === 0) {
                    this.shake = Math.max(this.shake, 4);
                    this.dust(key === "brain" ? { x: 0, y: 0 } : building.slot, view_.size, 22);
                }
            }

            const started = this.constructions.get(key);

            if (building.present && started !== undefined && now - started < buildDuration) {
                view_.bornAt = started;
                this.raise(view_);
            } else {
                this.constructions.delete(key);
            }
        }

        for (const key of this.previouslyPresent) {
            if (!present.has(key)) {
                const building = [map.hq, ...map.buildings].find(each => each.capability.key === key);

                if (building) {
                    const at = key === "brain" ? { x: 0, y: 0 } : building.slot;
                    const size = key === "brain" ? hqFootprint : footprint;
                    this.burst(at, 0xb8c7ff, 30, 200);
                    this.dust(at, size, 30);
                    this.constructions.delete(key);
                    this.sink(key, at, size);
                }
            }
        }

        this.previouslyPresent = present;

        const arrivingSources = map.sources.filter(source => !this.previousSources.has(source.id));

        for (const source of map.sources) {
            const result = this.addSource(source, view);
            const before = this.previousSources.get(source.id);
            const order = arrivingSources.indexOf(source);

            if (result && !first && order >= 0) {
                this.constructions.set(result.key, now + Math.min(order, 30) * 90);

                if (order === 0) {
                    this.dust(source, result.size, 14);
                }
            }

            const started = result ? this.constructions.get(result.key) : undefined;

            if (result && started !== undefined && now - started < buildDuration) {
                result.bornAt = started;
                this.raise(result);
            }

            // A depot the layout shifted glides to its new place rather than jumping there.
            if (before && Math.hypot(before.x - source.x, before.y - source.y) > 2 && !this.moving) {
                const extras = [result?.glow, (this.sourceLabels.children.at(-1) as Container | undefined)].filter(Boolean) as Container[];
                this.glides.push({ root: result?.root ?? this.entities.children.at(-1) as Container, extras, from: before, to: { x: source.x, y: source.y }, life: 420 });
            }
        }

        const gone = [...this.previousSources].filter(([id]) => !map.sources.some(source => source.id === id));

        for (const [, place] of gone) {
            this.burst(place, 0xb8c7ff, 18, 160);
            this.dust(place, 90, 16);
            this.sink(place.ownerKey, place, 92);
        }

        this.previousSources = new Map(map.sources.map(source => [source.id, { x: source.x, y: source.y, ownerKey: source.ownerKey }]));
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
            standOnPlate(sprite, size);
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
        root.cursor = present && !isHq ? "grab" : "pointer";
        root.hitArea = { contains: (x: number, y: number) => Math.abs(x) / (size / 2) + Math.abs(y + size * 0.25) / (size * 0.55) <= 1 };
        root.on("pointerdown", event => this.grab(event, `building:${key}`, root, present && !isHq, size, () => this.callbacks.onBuildingTap(key)));
        root.on("pointerover", () => { if (!present) { body.alpha = 0.6; } });
        root.on("pointerout", () => { if (!present) { body.alpha = this.lastView.placingKey === key ? 0.75 : 0.32; } });

        this.entities.addChild(root);
        const result: BuildingView = { key, nature: capability.nature, root, body, emissive, glow, present, bornAt: -10000, flash: 0, size, color, build: null };

        if (glow) {
            this.placeGlows.set(`building:${key}`, glow);
        }
        this.views.set(key, result);

        return result;
    }

    private addSource(source: PlacedSource, view: RendererView): BuildingView | null {
        const root = new Container();
        root.position.set(source.x, source.y);
        root.zIndex = source.y;
        const color = source.nature === "Identity" ? 0xfff3e0 : natureColors[source.nature].glow;
        const body = new Container();
        root.addChild(body);
        const g = new Graphics();
        const place = `source:${source.id}`;
        const art = this.atlas.get(source.ownerKey);
        const depotArt = source.kind !== "agent" && source.kind !== "model" ? (art?.active ?? art?.dormant) : undefined;
        let size = source.kind === "agent" ? 150 : 84;

        if (view.selectedSource === source.id) {
            const ring = new Graphics();
            diamond(ring, 0, 0, (depotArt ? 104 : size) * 1.15).stroke({ width: 2.5, color: 0xffffff, alpha: 0.9 });
            diamond(ring, 0, 0, (depotArt ? 104 : size) * 1.27).stroke({ width: 1, color, alpha: 0.7 });
            root.addChild(ring);
        }

        if (depotArt) {
            // Every depot is a real building of its kind: a second Skills Depot looks like the first.
            size = source.kind === "skills" || source.kind === "mcp" ? 104 : 90;
            const sprite = new Sprite(depotArt);
            standOnPlate(sprite, size);
            body.addChild(sprite);

            if (source.remote !== undefined) {
                // A beacon marks a depot reached over the network; a local one stands plain.
                const badge = new Graphics();
                const tone = source.remote ? 0x40c4ff : 0xb0bec5;
                badge.circle(0, 0, 10).fill({ color: 0x05080d }).stroke({ width: 2, color: tone });

                if (source.remote) {
                    badge.arc(0, 4, 4, Math.PI * 1.2, Math.PI * 1.8).stroke({ width: 1.6, color: tone });
                    badge.arc(0, 4, 8, Math.PI * 1.25, Math.PI * 1.75).stroke({ width: 1.6, color: tone });
                    badge.circle(0, 4, 1.8).fill({ color: tone });
                } else {
                    badge.rect(-5, -3, 10, 7).fill({ color: tone });
                    badge.rect(-5, -5, 4, 2).fill({ color: tone });
                }

                badge.position.set(size * 0.34, -size * 0.62);
                root.addChild(badge);
            }
        } else {
            switch (source.kind) {
                case "agent": {
                    const brain = this.atlas.get("brain");
                    diamond(g, 0, 0, 150).fill({ color: 0x0d141c, alpha: 0.9 }).stroke({ width: 2, color: 0x40c4ff, alpha: 0.6 });
                    body.addChild(g);

                    if (brain?.active) {
                        const sprite = new Sprite(brain.active);
                        standOnPlate(sprite, 118);
                        body.addChild(sprite);
                    } else {
                        const hq = drawHeadquarters(true).art;
                        hq.scale.set(0.8);
                        body.addChild(hq);
                    }

                    break;
                }
                case "model":
                    diamond(g, 0, 0, 70).fill({ color: 0x141a22 }).stroke({ width: 1.5, color, alpha: 0.6 });
                    g.poly([-12, 0, -8, -120, 8, -120, 12, 0, 0, 6]).fill({ color: 0x2b3038 });
                    g.poly([0, 6, 12, 0, 8, -120, 0, -116]).fill({ color: 0x3a414c });
                    g.rect(-3, -112, 6, 96).fill({ color, alpha: 0.85 });
                    g.circle(0, -128, 9).fill({ color });
                    body.addChild(g);
                    break;
                case "mcp":
                    diamond(g, 0, 0, 64).fill({ color: 0x111820 }).stroke({ width: 1.5, color, alpha: 0.6 });
                    g.poly([-14, 0, -4, -62, 4, -62, 14, 0]).stroke({ width: 3, color: 0x3a414c });
                    g.ellipse(0, -66, 18, 8).fill({ color: 0x3a414c }).stroke({ width: 2, color, alpha: 0.9 });
                    g.circle(0, -66, 4).fill({ color });
                    body.addChild(g);
                    break;
                case "sink":
                    diamond(g, 0, 0, 54).fill({ color: 0x111820 }).stroke({ width: 1.5, color, alpha: 0.5 });
                    g.rect(-5, -46, 10, 46).fill({ color: 0x2b3038 });
                    g.circle(0, -50, 7).fill({ color });
                    body.addChild(g);
                    break;
                default: {
                    diamond(g, 0, 0, 84).fill({ color: 0x14100a, alpha: 0.9 }).stroke({ width: 1.5, color, alpha: 0.45 });
                    const shards: [number, number, number][] = [[-16, 4, 34], [6, -4, 46], [22, 6, 26], [-4, 12, 22]];

                    for (const [x, y, h] of shards) {
                        g.poly([x - 7, y, x, y - h, x + 7, y, x, y + 4]).fill({ color: 0x5c3608 });
                        g.poly([x, y - h, x + 7, y, x, y + 4]).fill({ color });
                    }

                    body.addChild(g);
                }
            }
        }

        let glow: Sprite | null = null;

        if (this.textures) {
            glow = new Sprite(this.textures.glow);
            glow.anchor.set(0.5);
            glow.tint = color;
            glow.position.set(source.x, source.y - 10);
            glow.width = source.kind === "agent" ? 230 : depotArt ? 190 : 130;
            glow.height = source.kind === "agent" ? 130 : depotArt ? 105 : 80;
            glow.alpha = 0.28;
            this.groundGlows.addChild(glow);
            this.placeGlows.set(place, glow);
        }

        root.eventMode = "static";
        root.cursor = "grab";
        root.hitArea = { contains: (x: number, y: number) => Math.abs(x) / (size / 2) + Math.abs(y + size * 0.3) / (size * 0.6) <= 1 };
        let last = 0;
        root.on("pointerdown", event => this.grab(event, place, root, true, size, () => {
            const now = performance.now();

            if (source.kind === "agent" && source.agentIndex !== undefined && now - last < 350) {
                this.callbacks.onOpenAgent(source.agentIndex);
            } else {
                this.callbacks.onSourceTap(source.id);
            }

            last = now;
        }));

        this.entities.addChild(root);

        const label = new BitmapText({ text: source.label, style: { fontFamily: "system-ui, sans-serif", fontSize: 12, fill: 0xdfe6ee } });
        label.anchor.set(0.5, 0);
        label.position.set(source.x, source.y + (source.kind === "agent" ? 40 : depotArt ? 30 : 24));
        label.alpha = 0.85;
        this.sourceLabels.addChild(label);
        this.placeLabels.set(place, label);

        const result: BuildingView = { key: place, nature: source.nature, root, body, emissive: null, glow, present: true, bornAt: -10000, flash: 0, size, color, build: null };
        this.views.set(place, result);

        return result;
    }

    private sink(key: string, at: Point, size: number): void {
        const art = this.atlas.get(key);
        const texture = art?.active ?? art?.dormant;

        if (texture) {
            const sprite = new Sprite(texture);
            standOnPlate(sprite, size);
            sprite.position.set(at.x, at.y);
            sprite.tint = 0x8a93a3;
            this.effects.addChild(sprite);
            this.sinking.push({ sprite, life: sinkDuration, baseY: at.y });
        }
    }

    // ---- picking things up on the map -------------------------------------------------

    private grab(event: FederatedPointerEvent, place: string, root: Container, movable: boolean, size: number, tap: () => void): void {
        event.stopPropagation();

        if (event.button !== 0) {
            return;
        }

        const world = this.toWorldFromScreen(event.global.x, event.global.y);
        this.moving = { place, root, movable, tap, start: { x: event.global.x, y: event.global.y }, offset: { x: root.x - world.x, y: root.y - world.y }, moved: false, size };
    }

    private carry(x: number, y: number): boolean {
        const moving = this.moving;

        if (!moving) {
            return false;
        }

        if (!moving.moved && moving.movable && Math.hypot(x - moving.start.x, y - moving.start.y) > 7) {
            moving.moved = true;
            moving.root.cursor = "grabbing";
            const glow = this.placeGlows.get(moving.place);

            if (glow) {
                glow.visible = false;
            }
        }

        if (moving.moved) {
            const world = this.toWorldFromScreen(x, y);
            const label = this.placeLabels.get(moving.place);
            const before = { x: moving.root.x, y: moving.root.y };
            moving.root.position.set(world.x + moving.offset.x, world.y + moving.offset.y - 14);

            if (label) {
                label.x += moving.root.x - before.x;
                label.y += moving.root.y - before.y;
            }
            moving.root.zIndex = 100000;
        }

        return true;
    }

    private putDown(): boolean {
        const moving = this.moving;

        if (!moving) {
            return false;
        }

        this.moving = null;

        if (moving.moved) {
            const at = { x: moving.root.x, y: moving.root.y + 14 };
            moving.root.position.set(at.x, at.y);
            this.dust(at, moving.size, 12);
            this.shake = Math.max(this.shake, 2.5);
            this.callbacks.onMove(moving.place, at);
        } else {
            moving.tap();
        }

        return true;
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

        let head: Sprite | null = null;

        if (this.units.packet) {
            head = new Sprite(this.units.packet);
            head.anchor.set(0.5);
            head.tint = color;
            head.position.set(from.x, from.y);
            this.effects.addChild(head);
        }

        this.flights.push({ from, to, control, t: 0, duration: Math.max(380, (distance / packetSpeed) * 1000), color, event, trail, head });

        // A call that reaches a source sends a squad out to it on foot, so busy depots draw a crowd.
        if (!event.denied && !event.held && event.to.startsWith("source:") !== event.from.startsWith("source:")) {
            const [home, away] = event.to.startsWith("source:") ? [from, to] : [to, from];
            this.dispatch(home, away);
        }
    }

    private arrive(event: TrafficEvent, at: Point, color: number): void {
        const target = event.to.startsWith("building:") ? event.to.slice(9) : event.to === "hq" ? "brain" : event.to.startsWith("source:") ? event.to : null;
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
        let lock: Container;

        if (this.units.padlock) {
            const sprite = new Sprite(this.units.padlock);
            sprite.anchor.set(0.5, 0.6);
            sprite.scale.set(0.34);
            lock = sprite;
        } else {
            const drawn = new Graphics();
            drawn.roundRect(-14, -12, 28, 22, 4).fill({ color: approvalColor });
            drawn.arc(0, -12, 9, Math.PI, 0).stroke({ width: 4, color: approvalColor });
            drawn.circle(0, -2, 3).fill({ color: 0x3a2a00 });
            lock = drawn;
        }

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

        if (this.lastView.live) {
            this.liveClock += dt;

            // A lone frame waits a beat so it reads as its own decision; a backlog - a fleet
            // answering at once - drains faster the longer it grows, so the map never trails the
            // runs by more than about a second.
            const spacing = Math.max(16, 180 / Math.max(1, this.liveQueue.length / 2));

            while (this.liveQueue.length > 0 && this.liveClock >= spacing) {
                this.liveClock -= spacing;
                this.launch(this.liveQueue.shift()!);
            }

            if (this.liveQueue.length === 0) {
                this.liveClock = Math.min(this.liveClock, spacing);
            }
        } else if (this.lastView.simulate && !this.lastMap?.fogged) {
            for (const event of this.simulator.tick(dt)) {
                this.launch(event);
            }
        } else if (this.lastView.simulate) {
            this.simulator.tick(dt).forEach(event => this.count(event));
        }

        for (const view of this.views.values()) {
            if (view.build) {
                this.construct(view, dt);
            } else if (view.present && view.body.scale.y !== 1) {
                const settle = Math.min(1, (this.elapsed - view.bornAt - buildDuration) / 260);
                view.body.scale.set(1, settle >= 1 ? 1 : 1 + 0.08 * Math.sin(settle * Math.PI));
            }

            view.flash = Math.max(0, view.flash - dt / 420);

            if (view.emissive) {
                const breathing = 0.08 + 0.1 * ((Math.sin(seconds * 1.6 + view.root.x * 0.01) + 1) / 2);
                view.emissive.alpha = breathing + view.flash * 0.55;
            }

            if (view.glow) {
                const rising = view.build ? Math.max(0, Math.min(1, (this.elapsed - view.bornAt) / buildDuration)) : 1;
                view.glow.alpha = (0.26 + 0.12 * pulse + view.flash * 0.4) * rising;
            }
        }

        this.flyPackets(dt);
        this.walkSquads(dt);
        this.flySparks(dt);

        for (const marker of [...this.markers]) {
            marker.life -= dt;
            const t = 1 - marker.life / marker.max;

            if (marker.graphic instanceof Graphics && marker.max === 600) {
                marker.graphic.scale.set(1 + t * 3);
            } else {
                marker.graphic.y -= dt * (marker.graphic instanceof Text ? 0.035 : 0.01);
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

        this.sinkRuins(dt);
        this.glide(dt);

        if (this.moving?.moved) {
            const { root, size } = this.moving;
            diamond(this.highlights, root.x, root.y + 14, size * (1.05 + pulse * 0.08)).fill({ color: 0xffffff, alpha: 0.08 }).stroke({ width: 2, color: 0xffffff, alpha: 0.7 });
            this.highlights.ellipse(root.x, root.y + 18, size * 0.3, size * 0.3 * squash * 0.6).fill({ color: 0x000000, alpha: 0.35 });
        }
        this.drawGhost(dt, pulse);
        this.moveCamera(dt);
        this.shakeCamera(dt);
        this.fallSnow(dt);
        this.reportStats(dt);
        this.drawMinimap(dt);
    }

    // ---- construction, demolition and the placement ghost -----------------------------

    private raise(view: BuildingView): void {
        const sprite = view.body.children.find(child => child instanceof Sprite) as Sprite | undefined;
        const height = sprite ? sprite.texture.height * sprite.scale.y : 0;
        const top = sprite ? -sprite.anchor.y * height : -view.size * 0.95;
        const bottom = sprite ? (1 - sprite.anchor.y) * height : view.size * 0.3;
        const mask = new Graphics();
        const rig = new Graphics();
        view.root.addChild(mask, rig);
        view.body.mask = mask;
        view.build = { mask, rig, top, bottom, dust: 0 };
        this.construct(view, 0);
    }

    private construct(view: BuildingView, dt: number): void {
        const build = view.build!;
        const t = (this.elapsed - view.bornAt) / buildDuration;
        const { size, color } = view;

        if (t < 0) {
            build.mask.clear().rect(0, 0, 0, 0).fill({ color: 0xffffff });
            build.rig.clear();

            return;
        }
        const half = size / 2;

        if (t >= 1) {
            view.body.mask = null;
            build.mask.destroy();
            build.rig.destroy();
            view.build = null;
            view.flash = 1;
            view.body.scale.set(1, 0.92);
            const at = { x: view.root.x, y: view.root.y };
            this.shockwave(at, color);
            this.burst({ x: at.x, y: at.y - size * 0.3 }, color, 34, 220);
            this.shake = Math.max(this.shake, 7);
            const online = this.label("ONLINE", at.x, at.y - size * 0.95, 13, color);
            online.style.fontWeight = "800";
            online.style.letterSpacing = 3;
            this.effects.addChild(online);
            this.markers.push({ graphic: online, life: 1500, max: 1500 });

            return;
        }

        const laid = Math.min(1, t / 0.16);
        const climb = Math.max(0, Math.min(1, (t - 0.16) / 0.74));
        const eased = 1 - Math.pow(1 - climb, 2.2);
        const edge = build.bottom - (build.bottom - build.top) * eased;

        build.mask.clear().rect(-size, edge, size * 2, build.bottom - edge + size * 0.4).fill({ color: 0xffffff });

        const rig = build.rig.clear();
        // The foundation: a plate traced corner to corner, then filled.
        const corners = [[-half, 0], [0, -half / 2], [half, 0], [0, half / 2]];
        rig.moveTo(corners[0][0], corners[0][1]);

        for (let side = 1; side <= 4 * laid; side++) {
            const [x, y] = corners[side % 4];
            rig.lineTo(x, y);
        }

        const partial = 4 * laid - Math.floor(4 * laid);

        if (laid < 1) {
            const from = corners[Math.floor(4 * laid) % 4];
            const to = corners[(Math.floor(4 * laid) + 1) % 4];
            rig.lineTo(from[0] + (to[0] - from[0]) * partial, from[1] + (to[1] - from[1]) * partial);
        }

        rig.stroke({ width: 2.5, color, alpha: 0.95 });
        diamond(rig, 0, 0, size * 0.98).fill({ color, alpha: 0.12 * laid });

        if (climb > 0) {
            // Scaffolding climbs ahead of the reveal.
            const height = Math.max(edge - 18, build.top);
            const poles = [-half * 0.72, -half * 0.24, half * 0.24, half * 0.72];

            for (const x of poles) {
                const footY = (half / 2) * (1 - Math.abs(x) / half) * 0.6;
                rig.moveTo(x, footY).lineTo(x, height);
            }

            for (let y = 0; y > height; y -= 22) {
                rig.moveTo(poles[0], y).lineTo(poles[3], y);
            }

            rig.stroke({ width: 1.5, color: 0xcfd8e3, alpha: 0.55 * (1 - climb * 0.6) });

            // The scan line welding the structure into place.
            rig.moveTo(-half * 0.85, edge).lineTo(half * 0.85, edge).stroke({ width: 3, color, alpha: 0.95 });
            rig.moveTo(-half * 0.95, edge).lineTo(half * 0.95, edge).stroke({ width: 9, color, alpha: 0.18 });

            build.dust -= dt;

            if (build.dust <= 0) {
                build.dust = 70;
                this.dust({ x: view.root.x, y: view.root.y }, size, 2);
                this.weld({ x: view.root.x + (Math.random() - 0.5) * size * 0.8, y: view.root.y + edge }, color);
            }
        }

        // The progress bar, segmented the way a command card counts down a build.
        const barWidth = Math.min(160, size * 0.8);
        const barY = build.top - 16;
        const segments = 12;
        const filled = Math.floor((laid * 0.16 + climb * 0.84) * segments + 0.0001);
        rig.roundRect(-barWidth / 2 - 3, barY - 3, barWidth + 6, 12, 3).fill({ color: 0x05080d, alpha: 0.85 }).stroke({ width: 1, color, alpha: 0.6 });

        for (let index = 0; index < segments; index++) {
            const w = barWidth / segments;
            rig.rect(-barWidth / 2 + index * w + 1, barY, w - 2, 6).fill({ color: index < filled ? color : 0x1b2430, alpha: index < filled ? 1 : 0.9 });
        }
    }

    private dust(at: Point, size: number, count: number): void {
        for (let index = 0; index < count; index++) {
            const particle = this.take();

            if (!particle) {
                return;
            }

            const angle = Math.random() * Math.PI * 2;
            const reach = size * (0.35 + Math.random() * 0.25);
            particle.x = at.x + Math.cos(angle) * reach;
            particle.y = at.y + Math.sin(angle) * reach * squash * 0.6;
            particle.tint = 0x9aa6b8;
            const max = 700 + Math.random() * 500;
            this.sparks.push({ particle, vx: Math.cos(angle) * 30, vy: -20 - Math.random() * 30, life: max, max, size: 0.3 + Math.random() * 0.3 });
        }
    }

    private weld(at: Point, color: number): void {
        const particle = this.take();

        if (particle) {
            particle.x = at.x;
            particle.y = at.y;
            particle.tint = Math.random() < 0.5 ? 0xffffff : color;
            const max = 260 + Math.random() * 200;
            this.sparks.push({ particle, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 80, life: max, max, size: 0.08 + Math.random() * 0.06 });
        }
    }

    private glide(dt: number): void {
        for (let index = this.glides.length - 1; index >= 0; index--) {
            const glide = this.glides[index];
            glide.life -= dt;
            const t = 1 - Math.max(0, glide.life) / 420;
            const eased = 1 - Math.pow(1 - t, 3);
            const x = glide.from.x + (glide.to.x - glide.from.x) * eased;
            const y = glide.from.y + (glide.to.y - glide.from.y) * eased;

            if (glide.root.destroyed) {
                this.glides.splice(index, 1);
                continue;
            }

            const dx = x - glide.root.x;
            const dy = y - glide.root.y;
            glide.root.position.set(x, y);
            glide.extras.forEach(extra => { if (!extra.destroyed) { extra.x += dx; extra.y += dy; } });

            if (glide.life <= 0) {
                this.glides.splice(index, 1);
            }
        }
    }

    private sinkRuins(dt: number): void {
        for (let index = this.sinking.length - 1; index >= 0; index--) {
            const ruin = this.sinking[index];
            ruin.life -= dt;
            const t = 1 - ruin.life / sinkDuration;
            ruin.sprite.y = ruin.baseY + t * t * 40;
            ruin.sprite.x += (Math.random() - 0.5) * 3 * (1 - t);
            ruin.sprite.alpha = Math.max(0, 1 - t * 1.1);

            if (ruin.life <= 0) {
                ruin.sprite.destroy();
                this.sinking.splice(index, 1);
            }
        }
    }

    private drawGhost(dt: number, pulse: number): void {
        const state = this.ghostState;
        const plate = this.ghostPlate.clear();

        if (!state || !state.visible) {
            this.ghost.visible = false;

            if (state && !state.visible) {
                this.ghostSprite?.destroy();
                this.ghostSprite = null;
                this.ghostState = null;
            }

            return;
        }

        this.ghost.visible = true;
        const size = state.key === "brain" ? hqFootprint : footprint;
        const goal = state.ok ? state.target : state.cursor;
        state.at ??= { ...state.cursor };
        const pull = 1 - Math.exp(-dt / (state.ok ? 55 : 30));
        state.at.x += (goal.x - state.at.x) * pull;
        state.at.y += (goal.y - state.at.y) * pull;
        state.snapped += ((state.ok ? 1 : 0) - state.snapped) * Math.min(1, dt / 90);
        const color = state.ok ? 0x69f0ae : deniedColor;
        const lift = (1 - state.snapped) * 22 + Math.sin(this.elapsed / 180) * 3 * (1 - state.snapped);

        // The tether from the cursor to the slot, dashed like a rally line.
        const dx = state.target.x - state.cursor.x;
        const dy = state.target.y - state.cursor.y;
        const length = Math.hypot(dx, dy);

        if (length > 30) {
            const step = 18;
            const offset = (this.elapsed / 30) % step;

            for (let d = offset; d < length - 10; d += step) {
                const a = d / length;
                const b = Math.min(1, (d + 9) / length);
                plate.moveTo(state.cursor.x + dx * a, state.cursor.y + dy * a).lineTo(state.cursor.x + dx * b, state.cursor.y + dy * b);
            }

            plate.stroke({ width: 2, color, alpha: 0.55 });
        }

        // The slot itself waits, pulsing, so the player always knows where it goes.
        diamond(plate, state.target.x, state.target.y, size * (1.02 + pulse * 0.08)).stroke({ width: 2, color: 0x69f0ae, alpha: 0.35 + pulse * 0.35 });

        // The footprint under the ghost: a gridded plate with corner brackets.
        const { x, y } = state.at;
        const half = size / 2;
        diamond(plate, x, y, size).fill({ color, alpha: 0.16 + 0.1 * pulse }).stroke({ width: 2, color, alpha: 0.95 });

        const L = [x - half, y], T = [x, y - half / 2], R = [x + half, y], B = [x, y + half / 2];
        const along = (p: number[], q: number[], f: number) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];

        for (let index = 1; index < 4; index++) {
            const f = index / 4;
            const [ax, ay] = along(L, B, f), [bx, by] = along(T, R, f);
            const [cx, cy] = along(L, T, f), [ex, ey] = along(B, R, f);
            plate.moveTo(ax, ay).lineTo(bx, by).moveTo(cx, cy).lineTo(ex, ey);
        }

        plate.stroke({ width: 1, color, alpha: 0.3 });

        if (!state.ok) {
            const r = size * 0.16;
            plate.moveTo(x - r, y - r * squash).lineTo(x + r, y + r * squash).moveTo(x + r, y - r * squash).lineTo(x - r, y + r * squash)
                .stroke({ width: 4, color: deniedColor, alpha: 0.9 });
        }

        if (lift > 1) {
            plate.ellipse(x, y + 4, half * 0.55, half * 0.55 * squash * 0.6).fill({ color: 0x000000, alpha: 0.35 });
        }

        if (this.ghostSprite) {
            this.ghostSprite.position.set(x, y - lift);
            this.ghostSprite.alpha = 0.55 + 0.2 * pulse * state.snapped;
            this.ghostSprite.tint = state.ok ? 0xc8ffe2 : 0xff8a8a;
        }
    }

    private shakeCamera(dt: number): void {
        if (this.shake > 0.05) {
            this.app.stage.position.set((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
            this.shake *= Math.exp(-dt / 90);
        } else if (this.app.stage.x !== 0 || this.app.stage.y !== 0) {
            this.shake = 0;
            this.app.stage.position.set(0, 0);
        }
    }

    // ---- the squads -------------------------------------------------------------------

    private squadSprite(): Sprite | null {
        if (this.units.squad.length < 8) {
            return null;
        }

        const sprite = new Sprite(this.units.squad[4]);
        sprite.anchor.set(0.5, 0.75);
        sprite.scale.set(squadScale);
        sprite.eventMode = "none";
        this.entities.addChild(sprite);

        return sprite;
    }

    private dispatch(from: Point, to: Point): void {
        if (this.squads.length >= maxSquads) {
            return;
        }

        const start = { x: from.x, y: from.y + 30 };
        const end = { x: to.x, y: to.y + 34 };
        const sprite = this.squadSprite();

        if (!sprite) {
            return;
        }

        sprite.position.set(start.x, start.y);
        sprite.alpha = 0;
        const distance = Math.hypot(end.x - start.x, end.y - start.y);
        this.squads.push({ sprite, from: start, to: end, t: 0, duration: Math.max(900, (distance / squadSpeed) * 1000), phase: "out", wait: 700 });
    }

    private raisePatrols(): void {
        for (let index = 0; index < patrolCount; index++) {
            const sprite = this.squadSprite();

            if (!sprite) {
                return;
            }

            const direction = index % 2 === 0 ? 1 : -1;
            this.patrols.push({ sprite, angle: (index / patrolCount) * Math.PI * 2 + 0.4, speed: direction * (0.035 + index * 0.006) });
        }
    }

    private face(sprite: Sprite, dx: number, dy: number): void {
        if (Math.abs(dx) + Math.abs(dy) > 0.01) {
            sprite.texture = this.units.squad[facingOf(dx, dy)];
        }
    }

    private walkSquads(dt: number): void {
        const fogged = this.lastMap?.fogged ?? true;
        const stride = Math.sin(this.elapsed / 110);

        for (const squad of [...this.squads]) {
            const { sprite } = squad;

            if (squad.phase === "wait") {
                squad.wait -= dt;
                sprite.y = squad.to.y;

                if (squad.wait <= 0) {
                    squad.phase = "back";
                    squad.t = 0;
                    this.face(sprite, squad.from.x - squad.to.x, squad.from.y - squad.to.y);
                }

                continue;
            }

            squad.t = Math.min(1, squad.t + dt / squad.duration);
            const [a, b] = squad.phase === "out" ? [squad.from, squad.to] : [squad.to, squad.from];
            const ease = squad.t < 0.5 ? 2 * squad.t * squad.t : 1 - Math.pow(-2 * squad.t + 2, 2) / 2;
            const x = a.x + (b.x - a.x) * ease;
            const y = a.y + (b.y - a.y) * ease;
            this.face(sprite, b.x - a.x, b.y - a.y);
            sprite.position.set(x, y - Math.abs(stride) * 2.5);
            sprite.zIndex = y;
            sprite.alpha = squad.phase === "out" ? Math.min(1, squad.t * 6) : Math.min(1, (1 - squad.t) * 6);

            if (squad.t >= 1) {
                if (squad.phase === "out") {
                    squad.phase = "wait";
                    this.burst({ x, y: y - 10 }, 0x80d8ff, 4, 40);
                } else {
                    sprite.destroy();
                    this.squads.splice(this.squads.indexOf(squad), 1);
                }
            }
        }

        const radius = this.wall + 34;

        for (const patrol of this.patrols) {
            patrol.angle += patrol.speed * dt / 1000;
            const x = Math.cos(patrol.angle) * radius;
            const y = Math.sin(patrol.angle) * radius * squash;
            const dx = -Math.sin(patrol.angle) * patrol.speed;
            const dy = Math.cos(patrol.angle) * squash * patrol.speed;
            this.face(patrol.sprite, dx, dy);
            patrol.sprite.position.set(x, y - Math.abs(stride) * 2);
            patrol.sprite.zIndex = y;
            patrol.sprite.visible = !fogged;
        }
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

            if (flight.head) {
                const lead = flight.trail[0];
                flight.head.position.set(lead.x, lead.y + Math.sin(this.elapsed / 90) * 1.5);
                flight.head.scale.set(0.32 * zoom);
            }

            if (done) {
                flight.head?.destroy();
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
            simulated: !this.lastView.live,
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
        stage.on("pointerup", () => { dragging = null; this.putDown(); });
        stage.on("pointerupoutside", () => { dragging = null; this.putDown(); });
        stage.on("pointermove", event => {
            if (this.carry(event.global.x, event.global.y)) {
                return;
            }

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

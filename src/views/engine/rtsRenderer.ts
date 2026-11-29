// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { Application, Container, Graphics, Text } from "pixi.js";
import { ringRadii, sectorArcs, type Sector } from "../../models/layouts/polarLayout";
import type { Building, StudioMap } from "../../models/studios/studioMap";
import { drawBuilding, drawHeadquarters } from "./buildingArt";
import { natureColors } from "./palette";

export interface RendererCallbacks {
    onBuildingTap: (key: string) => void;
}

export interface RendererView {
    selectedKey: string | null;
    placingKey: string | null;
}

const squash = 0.55;
const outerRadius = 500;

function iso(radius: number, angle: number): [number, number] {
    const radians = (angle * Math.PI) / 180;

    return [radius * Math.cos(radians), radius * Math.sin(radians) * squash];
}

// The tactical map: a polar grid in 2:1 isometric, the HQ at its centre, every building at its
// fixed slot. It draws what it is given and reports taps; it decides nothing.
export class RtsRenderer {
    private readonly app = new Application();
    private readonly world = new Container();
    private readonly ground = new Graphics();
    private readonly labels = new Container();
    private readonly buildings = new Container();
    private readonly fog = new Graphics();
    private readonly highlights = new Graphics();
    private readonly units = new Container();
    private core: Graphics | null = null;
    private ignited = false;
    private fogTarget = 0;
    private elapsed = 0;
    private placingSlot: { x: number; y: number; color: number } | null = null;
    private ready = false;
    private destroyed = false;

    constructor(private readonly callbacks: RendererCallbacks) { }

    public async mount(host: HTMLElement): Promise<void> {
        await this.app.init({ background: 0x0a0d12, resizeTo: host, antialias: true, resolution: window.devicePixelRatio || 1, autoDensity: true });

        if (this.destroyed) {
            this.app.destroy(true);

            return;
        }

        host.appendChild(this.app.canvas);
        // The fog hides what moves (units, packets) and dims the ground; the buildings you placed
        // stay visible, because you built them.
        this.world.addChild(this.ground, this.fog, this.labels, this.highlights, this.units, this.buildings);
        this.app.stage.addChild(this.world);
        this.drawGround();
        this.drawFog();
        this.fog.alpha = 0;
        this.fog.eventMode = "none";
        this.centre();
        this.enableCamera(host);
        this.app.ticker.add(ticker => this.animate(ticker.deltaMS));
        this.ready = true;
    }

    public render(map: StudioMap, view: RendererView): void {
        if (!this.ready) {
            return;
        }

        this.buildings.removeChildren().forEach(child => child.destroy({ children: true }));

        const ordered = [...map.buildings].sort((first, second) => first.slot.y - second.slot.y);
        const before = ordered.filter(building => building.slot.y < 0);
        const after = ordered.filter(building => building.slot.y >= 0);

        before.forEach(building => this.addBuilding(building, view));
        this.addHeadquarters(map.hq, view);
        after.forEach(building => this.addBuilding(building, view));

        const placing = map.buildings.find(building => building.capability.key === view.placingKey);
        this.placingSlot = placing
            ? { x: placing.slot.x, y: placing.slot.y, color: natureColors[placing.capability.nature].glow }
            : null;

        this.fogTarget = map.fogged ? 0.55 : 0;
    }

    public destroy(): void {
        this.destroyed = true;

        if (this.ready) {
            this.app.destroy(true, { children: true });
        }
    }

    private addHeadquarters(hq: Building, view: RendererView): void {
        this.ignited = hq.present;
        const { art, core } = drawHeadquarters(hq.present);
        this.core = core;
        this.makeTappable(art, hq.capability.key);
        art.addChild(this.label(hq.present ? hq.capability.building : "Empty Seed", 0, 46, 13, 0xffffff));

        if (view.selectedKey === "brain") {
            art.addChildAt(new Graphics().ellipse(0, 0, 80, 44).stroke({ width: 2, color: 0xffffff, alpha: 0.8 }), 0);
        }

        if (hq.issues.length > 0) {
            art.addChild(new Graphics().circle(46, -90, 8).fill({ color: 0xd50000 }));
        }

        this.buildings.addChild(art);
    }

    private addBuilding(building: Building, view: RendererView): void {
        const { capability, slot, present } = building;
        const art = drawBuilding(capability.key, capability.nature, present);
        art.position.set(slot.x, slot.y);
        art.alpha = present ? 1 : 0.6;

        if (view.selectedKey === capability.key) {
            art.addChildAt(new Graphics().ellipse(0, 2, 40, 20).stroke({ width: 2, color: 0xffffff, alpha: 0.9 }), 0);
        }

        const issues = building.issues.length + building.companions.reduce((count, companion) => count + companion.issues.length, 0);

        if (issues > 0) {
            art.addChild(new Graphics().circle(26, -50, 7).fill({ color: 0xd50000 }));
        }

        art.addChild(this.label(capability.building, 0, 22, 11, present ? 0xe7e9ed : 0x8d97a5));
        this.makeTappable(art, capability.key);
        this.buildings.addChild(art);
    }

    private makeTappable(target: Container, key: string): void {
        target.eventMode = "static";
        target.cursor = "pointer";
        target.on("pointertap", event => {
            event.stopPropagation();
            this.callbacks.onBuildingTap(key);
        });
    }

    private label(text: string, x: number, y: number, size: number, fill: number): Text {
        const label = new Text({
            text,
            style: { fontFamily: "system-ui, sans-serif", fontSize: size, fill, fontWeight: "600", letterSpacing: 0.4 },
            resolution: (window.devicePixelRatio || 1) * 2
        });

        label.anchor.set(0.5, 0);
        label.position.set(x, y);

        return label;
    }

    private drawGround(): void {
        const g = this.ground;

        g.ellipse(0, 0, outerRadius + 60, (outerRadius + 60) * squash).fill({ color: 0x10151c });

        for (const sector of Object.keys(sectorArcs) as Sector[]) {
            const { start, end } = sectorArcs[sector];
            const points: number[] = [0, 0];

            for (let angle = start; angle <= end; angle += 3) {
                points.push(...iso(outerRadius, angle));
            }

            g.poly(points).fill({ color: natureColors[sector].base, alpha: 0.07 });
            g.moveTo(0, 0).lineTo(...iso(outerRadius, start)).stroke({ width: 1, color: 0x2b3038, alpha: 0.9 });

            const [x, y] = iso(outerRadius + 40, (start + end) / 2);
            const step = { Data: "Recall", Decision: "Think", Direction: "Act" }[sector];
            this.labels.addChild(this.label(`${sector.toUpperCase()} DISTRICT`, x, y - 14, 15, natureColors[sector].glow));
            this.labels.addChild(this.label(`(${step})`, x, y + 4, 12, 0x9aa3b1));
        }

        const ringNames: [number, string][] = [[1, "CORE"], [2, "RELIABLE"], [3, "ENTERPRISE · CRITICAL"]];

        for (const [ring, name] of ringNames) {
            const radius = ringRadii[ring as 1 | 2 | 3];
            g.ellipse(0, 0, radius, radius * squash).stroke({ width: 1.5, color: 0x9aa3b1, alpha: 0.22 });
            this.labels.addChild(this.label(name, 0, -radius * squash - 14, 10, 0x6b7280));
        }
    }

    private animate(deltaMS: number): void {
        this.elapsed += deltaMS;
        const pulse = (Math.sin(this.elapsed / 600) + 1) / 2;

        if (this.core) {
            this.core.alpha = this.ignited ? 0.85 + pulse * 0.15 : 0.35 + pulse * 0.35;
        }

        this.fog.alpha += (this.fogTarget - this.fog.alpha) * Math.min(1, deltaMS / 160);

        this.highlights.clear();

        if (this.placingSlot) {
            const { x, y, color } = this.placingSlot;
            this.highlights.ellipse(x, y, 40 + pulse * 8, (40 + pulse * 8) * squash).stroke({ width: 2, color, alpha: 0.5 + pulse * 0.5 });
            this.highlights.ellipse(x, y, 34, 34 * squash).fill({ color, alpha: 0.12 + pulse * 0.1 });
        }
    }

    private drawFog(): void {
        const radius = outerRadius + 60;
        this.fog.ellipse(0, 0, radius, radius * squash).fill({ color: 0x05070a });
        this.fog.ellipse(0, 0, 120, 120 * squash).cut();
    }

    private centre(): void {
        this.world.position.set(this.app.screen.width / 2, this.app.screen.height / 2);
        const fit = Math.min(this.app.screen.width / ((outerRadius + 120) * 2), this.app.screen.height / ((outerRadius + 120) * 2 * squash + 120));
        this.world.scale.set(Math.max(0.35, Math.min(1.4, fit)));
    }

    private enableCamera(host: HTMLElement): void {
        const stage = this.app.stage;
        stage.eventMode = "static";
        stage.hitArea = this.app.screen;
        let dragging: { x: number; y: number } | null = null;

        stage.on("pointerdown", event => { dragging = { x: event.global.x - this.world.x, y: event.global.y - this.world.y }; });
        stage.on("pointerup", () => { dragging = null; });
        stage.on("pointerupoutside", () => { dragging = null; });
        stage.on("pointermove", event => {
            if (dragging) {
                this.world.position.set(event.global.x - dragging.x, event.global.y - dragging.y);
            }
        });

        host.addEventListener("wheel", event => {
            event.preventDefault();
            const rect = host.getBoundingClientRect();
            const pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
            const before = { x: (pointer.x - this.world.x) / this.world.scale.x, y: (pointer.y - this.world.y) / this.world.scale.y };
            const scale = Math.max(0.3, Math.min(2.5, this.world.scale.x * (event.deltaY < 0 ? 1.1 : 0.9)));
            this.world.scale.set(scale);
            this.world.position.set(pointer.x - before.x * scale, pointer.y - before.y * scale);
        }, { passive: false });
    }
}

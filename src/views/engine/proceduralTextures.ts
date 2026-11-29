// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------
import { Texture } from "pixi.js";

// Small textures painted once on a canvas: the glow every light is made of, a snowflake, the
// frozen ground, and the darkness at the edge of the screen.
function canvasTexture(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void): Texture {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext("2d")!);

    return Texture.from(canvas);
}

export interface ProceduralTextures {
    glow: Texture;
    spark: Texture;
    flake: Texture;
    ground: Texture;
    vignette: Texture;
}

export function createProceduralTextures(): ProceduralTextures {
    const glow = canvasTexture(128, 128, context => {
        const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
        gradient.addColorStop(0, "rgba(255,255,255,1)");
        gradient.addColorStop(0.25, "rgba(255,255,255,0.55)");
        gradient.addColorStop(0.6, "rgba(255,255,255,0.12)");
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        context.fillStyle = gradient;
        context.fillRect(0, 0, 128, 128);
    });

    const spark = canvasTexture(32, 32, context => {
        const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
        gradient.addColorStop(0, "rgba(255,255,255,1)");
        gradient.addColorStop(0.35, "rgba(255,255,255,0.9)");
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        context.fillStyle = gradient;
        context.fillRect(0, 0, 32, 32);
    });

    const flake = canvasTexture(16, 16, context => {
        const gradient = context.createRadialGradient(8, 8, 0, 8, 8, 8);
        gradient.addColorStop(0, "rgba(235,242,255,0.95)");
        gradient.addColorStop(1, "rgba(235,242,255,0)");
        context.fillStyle = gradient;
        context.fillRect(0, 0, 16, 16);
    });

    // Packed snow over dark steel: soft value noise in cold blues, tiled across the world.
    const ground = canvasTexture(256, 256, context => {
        const image = context.createImageData(256, 256);
        let seed = 7;
        const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        const grid = Array.from({ length: 17 }, () => Array.from({ length: 17 }, random));

        for (let j = 0; j < 17; j++) {
            grid[j][16] = grid[j][0];
        }

        grid[16] = grid[0];

        for (let y = 0; y < 256; y++) {
            for (let x = 0; x < 256; x++) {
                const gx = x / 16, gy = y / 16, ix = Math.floor(gx), iy = Math.floor(gy);
                const fx = gx - ix, fy = gy - iy;
                const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
                const top = grid[iy][ix] * (1 - sx) + grid[iy][ix + 1] * sx;
                const bottom = grid[iy + 1][ix] * (1 - sx) + grid[iy + 1][ix + 1] * sx;
                const n = top * (1 - sy) + bottom * sy;
                const grain = random() * 0.08;
                const value = 0.55 * n + grain;
                const index = (y * 256 + x) * 4;
                image.data[index] = 16 + value * 34;
                image.data[index + 1] = 21 + value * 40;
                image.data[index + 2] = 29 + value * 52;
                image.data[index + 3] = 255;
            }
        }

        context.putImageData(image, 0, 0);
    });

    const vignette = canvasTexture(512, 512, context => {
        const gradient = context.createRadialGradient(256, 256, 120, 256, 256, 360);
        gradient.addColorStop(0, "rgba(3,5,9,0)");
        gradient.addColorStop(0.65, "rgba(3,5,9,0.35)");
        gradient.addColorStop(1, "rgba(3,5,9,0.9)");
        context.fillStyle = gradient;
        context.fillRect(0, 0, 512, 512);
    });

    return { glow, spark, flake, ground, vignette };
}

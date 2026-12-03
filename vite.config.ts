// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";

// The built page loads nothing but itself. The schema validator compiles its checks at run time,
// hence 'unsafe-eval'; the dev server's hot reload needs inline scripts, so the policy is
// written into the build only. It connects to the agent hosts the person watches, wherever
// they are, hence connect-src over http and https; the renderer decodes textures in a worker
// it builds from a blob, after that worker checks it can decode by fetching a one-pixel data:
// image, hence data: too.
const contentSecurityPolicy: Plugin = {
    name: "content-security-policy",
    apply: "build",
    transformIndexHtml: html => html.replace(
        "<meta charset=\"UTF-8\" />",
        "<meta charset=\"UTF-8\" />\n    <meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'self'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' http: https: data:; worker-src 'self' blob:\" />")
};

// One build, two homes: relative asset paths let the same dist/ load from GitHub Pages
// and from the Electron shell's file:// origin.
// Agent hosts answer only their own origin, so in development the Studio reaches them through
// its own: /agent-hosts goes to the http(s) host named in X-Agent-Host, nowhere else, and the
// answer streams back frame by frame as the host writes it.
const agentHosts: Plugin = {
    name: "agent-hosts",
    configureServer(server) {
        server.middlewares.use("/agent-hosts", async (request, response) => {
            const named = request.headers["x-agent-host"];
            const host = (Array.isArray(named) ? named[0] : named ?? "").replace(/\/+$/, "");

            if (!/^https?:\/\/[^\s/]+$/i.test(host)) {
                response.statusCode = 400;
                response.end("X-Agent-Host must name an http or https host");

                return;
            }

            const chunks: Buffer[] = [];

            for await (const chunk of request) {
                chunks.push(chunk as Buffer);
            }

            try {
                const answer = await fetch(host + (request.url ?? "/"), {
                    method: request.method,
                    headers: { "Content-Type": request.headers["content-type"] ?? "application/json" },
                    body: request.method === "GET" || request.method === "HEAD" ? undefined : Buffer.concat(chunks)
                });

                response.statusCode = answer.status;
                response.setHeader("Content-Type", answer.headers.get("content-type") ?? "text/plain");
                response.setHeader("Cache-Control", "no-cache");

                const reader = answer.body?.getReader();

                for (let read = await reader?.read(); read && !read.done; read = await reader!.read()) {
                    response.write(read.value);
                }

                response.end();
            } catch (error) {
                response.statusCode = 502;
                response.end(`${host} did not answer: ${(error as Error).cause ?? (error as Error).message}`);
            }
        });
    }
};

export default defineConfig({
    base: "./",
    plugins: [react(), contentSecurityPolicy, agentHosts],
    server: { host: true },
    test: {
        globals: true,
        environment: "node",
        include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"]
    }
});

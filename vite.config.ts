// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";

// The built page loads nothing but itself. The schema validator compiles its checks at run time,
// hence 'unsafe-eval'; the dev server's hot reload needs inline scripts, so the policy is
// written into the build only.
const contentSecurityPolicy: Plugin = {
    name: "content-security-policy",
    apply: "build",
    transformIndexHtml: html => html.replace(
        "<meta charset=\"UTF-8\" />",
        "<meta charset=\"UTF-8\" />\n    <meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'self'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:\" />")
};

// One build, two homes: relative asset paths let the same dist/ load from GitHub Pages
// and from the Electron shell's file:// origin.
export default defineConfig({
    base: "./",
    plugins: [react(), contentSecurityPolicy],
    test: {
        globals: true,
        environment: "node",
        include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"]
    }
});

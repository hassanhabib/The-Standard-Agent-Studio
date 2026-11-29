// ---------------------------------------------------------------
// Copyright (c) Hassan Habib All rights reserved.
// Licensed under the The Standard Software License (TSSL)
// ---------------------------------------------------------------

import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// One build, two homes: relative asset paths let the same dist/ load from GitHub Pages
// and from the Electron shell's file:// origin.
export default defineConfig({
    base: "./",
    plugins: [react()],
    test: {
        globals: true,
        environment: "node",
        include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"]
    }
});

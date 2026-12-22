import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
// Preview build of the pack opening only (opening-test.html), for review.
export default defineConfig({ plugins: [react()], base: "./", build: { outDir: "/tmp/opening-dist", emptyOutDir: true, rollupOptions: { input: { index: resolve(__dirname, "opening-test.html") } } } });

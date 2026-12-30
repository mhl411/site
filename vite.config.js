import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
// Two pages: the site (index.html) and the separate Admin panel (admin.html).
export default defineConfig(({ mode }) => {
  // A production build without the backend env vars would silently ship a site with no accounts/orders.
  if (mode === "production") {
    const env = loadEnv(mode, process.cwd(), "VITE_");
    if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) throw new Error("Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY: copy .env.example to .env and fill it in before building.");
  }
  return {
  plugins: [react()],
  base: "./",
  build: { rollupOptions: { input: { main: resolve(__dirname, "index.html"), admin: resolve(__dirname, "admin.html") } } },
};
});

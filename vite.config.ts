import { defineConfig } from "vite";

// Settings follow Tauri's recommendations for a Vite frontend.
export default defineConfig({
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  envPrefix: ["VITE_", "TAURI_"],
  build: { target: "es2021", outDir: "dist" },
});

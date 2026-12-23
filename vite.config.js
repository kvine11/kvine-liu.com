import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Plain static site: React for the components, Tailwind for the styling.
// No server, no backend — `npm run build` emits a folder of static files.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The manifest lets scripts/bundle-size.mjs find the lazy world chunk. That
  // script owns the budget (gzipped), so Vite's raw-size warning is raised.
  build: { manifest: true, chunkSizeWarningLimit: 1500 },
  // Vitest reads this same config, so tests go through the same React
  // transform as the dev server. See TESTING.md.
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.jsx"],
    setupFiles: ["./test/setup.js"],
  },
});

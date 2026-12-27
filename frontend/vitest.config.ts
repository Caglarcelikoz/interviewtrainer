import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Separate from vite.config.ts: component tests do not need the Start server.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [viteReact()],
  test: { environment: "jsdom", include: ["src/**/*.test.{ts,tsx}"], globals: true },
});

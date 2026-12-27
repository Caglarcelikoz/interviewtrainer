import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  server: { port: 3000, host: "127.0.0.1", strictPort: true },
  resolve: { tsconfigPaths: true },
  // The React plugin has to come after the Start plugin.
  plugins: [tailwindcss(), tanstackStart(), viteReact()],
});

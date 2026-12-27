import { defineConfig } from "@playwright/test";

const FRONTEND = "http://localhost:3100";
const BACKEND_PORT = 8082;

/** Runs the built app against a backend with an empty database that disappears afterwards. Needs Docker and Chrome. */
export default defineConfig({
  testDir: "e2e",
  // There is one active round for the whole app, so the tests cannot run side by side.
  workers: 1,
  timeout: 20_000,
  use: { baseURL: FRONTEND, channel: "chrome", locale: "nl-BE", trace: "retain-on-failure" },
  webServer: [
    {
      command: `./mvnw -q spring-boot:test-run -Dspring-boot.run.arguments="--server.port=${BACKEND_PORT} --spring.profiles.active=local"`,
      cwd: "../backend",
      url: `http://localhost:${BACKEND_PORT}/api/v1/topics`,
      timeout: 90_000,
    },
    {
      command: "npm run build && npx vite preview --port 3100 --strictPort",
      url: `${FRONTEND}/icon.svg`,
      env: { BACKEND_URL: `http://localhost:${BACKEND_PORT}` },
      timeout: 60_000,
    },
  ],
});

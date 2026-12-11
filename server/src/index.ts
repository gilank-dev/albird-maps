import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { HeuristicLlm } from "./agent/heuristic.js";
import { loadConfig } from "./config.js";
import { createMockProviders } from "./providers/mock.js";

const config = loadConfig();

if (!config.mock) {
  // Live adapters (ORS, Overpass, Open-Meteo) are added in Task 7.
  console.error("Live providers are not implemented yet. Set MOCK_PROVIDERS=1.");
  process.exit(1);
}

// The 9router client is added in Task 6. Until then the keyword planner drives the same tools.
const app = createApp({
  mock: config.mock,
  providers: createMockProviders(),
  createLlm: () => new HeuristicLlm(),
  llmLabel: "heuristic",
});

const server = serve({ fetch: app.fetch, port: config.port, hostname: config.host }, (info) => {
  console.log(`albird-server listening on http://${info.address}:${info.port} (mock=${config.mock})`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}

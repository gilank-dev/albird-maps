import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { HeuristicLlm } from "./agent/heuristic.js";
import type { LlmClient } from "./agent/llm.js";
import { OpenAiCompatibleLlm } from "./agent/openai-llm.js";
import { loadConfig } from "./config.js";
import { createMockProviders } from "./providers/mock.js";
import { createOpenGeocodeProvider, createOsrmRouteProvider } from "./providers/open-dev.js";
import { createOrsGeocodeProvider, createOrsRouteProvider } from "./providers/ors.js";
import { createOverpassPlacesProvider } from "./providers/overpass.js";
import type { Providers } from "./providers/types.js";
import { createOpenMeteoWeatherProvider } from "./providers/weather.js";
import { PlanStore } from "./store/plans.js";

const config = loadConfig();

if (!config.mock && (!config.orsApiKey || !config.llmApiKey)) {
  console.error("MOCK_PROVIDERS=0 requires both ORS_API_KEY and LLM_API_KEY to be set.");
  process.exit(1);
}

let providers: Providers;
let providersLabel: string;
let exposedMock = config.mock;

if (!config.mock && config.orsApiKey) {
  providers = {
    routes: createOrsRouteProvider(config.orsApiKey),
    geocode: createOrsGeocodeProvider(config.orsApiKey),
    places: createOverpassPlacesProvider(),
    weather: createOpenMeteoWeatherProvider(),
  };
  providersLabel = "ors";
} else if (config.devOpenProviders) {
  providers = {
    routes: createOsrmRouteProvider(),
    geocode: createOpenGeocodeProvider(),
    places: createOverpassPlacesProvider(),
    weather: createOpenMeteoWeatherProvider(),
  };
  providersLabel = "open-dev";
  exposedMock = false;
} else {
  providers = createMockProviders();
  providersLabel = "mock";
}

let createLlm: () => LlmClient;
let llmLabel: string;

if (config.llmApiKey) {
  const fallback =
    config.llmFallbackBaseUrl && config.llmFallbackApiKey && config.llmFallbackModel
      ? {
          baseUrl: config.llmFallbackBaseUrl,
          apiKey: config.llmFallbackApiKey,
          model: config.llmFallbackModel,
        }
      : undefined;
  createLlm = () =>
    new OpenAiCompatibleLlm({
      primary: {
        baseUrl: config.llmBaseUrl,
        apiKey: config.llmApiKey!,
        model: config.llmModel,
      },
      ...(fallback ? { fallback } : {}),
    });
  llmLabel = `gemini:${config.llmModel}`;
} else {
  createLlm = () => new HeuristicLlm();
  llmLabel = "heuristic";
}

const store = new PlanStore(undefined, undefined, config.dataDir ? { dataDir: config.dataDir } : {});

const app = createApp({
  mock: exposedMock,
  providers,
  providersLabel,
  createLlm,
  llmLabel,
  store,
  trustedProxyHops: config.trustedProxyHops,
});

const server = serve({ fetch: app.fetch, port: config.port, hostname: config.host }, (info) => {
  console.log(
    `albird-server listening on http://${info.address}:${info.port} (providers=${providersLabel}, llm=${llmLabel}, dataDir=${config.dataDir ?? "memory"})`,
  );
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    store.flushSnapshot();
    server.close(() => process.exit(0));
  });
}

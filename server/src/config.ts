import { z } from "zod";

const OptionalTrimmed = z
  .string()
  .optional()
  .transform((v) => {
    const t = v?.trim();
    return t ? t : undefined;
  });

const EnvSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  HOST: z.string().default("127.0.0.1"),
  MOCK_PROVIDERS: z
    .enum(["0", "1"])
    .default("1")
    .transform((v) => v === "1"),
  DEV_OPEN_PROVIDERS: z
    .enum(["0", "1"])
    .default("0")
    .transform((v) => v === "1"),
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(1),
  DATA_DIR: OptionalTrimmed,
  ORS_API_KEY: OptionalTrimmed,
  LLM_BASE_URL: z.string().trim().default("https://generativelanguage.googleapis.com/v1beta/openai/"),
  LLM_API_KEY: OptionalTrimmed,
  LLM_MODEL: z.string().trim().default("gemini-2.5-flash"),
  LLM_FALLBACK_BASE_URL: OptionalTrimmed,
  LLM_FALLBACK_API_KEY: OptionalTrimmed,
  LLM_FALLBACK_MODEL: OptionalTrimmed,
});

export type Config = {
  port: number;
  host: string;
  mock: boolean;
  devOpenProviders: boolean;
  trustedProxyHops: number;
  dataDir?: string;
  orsApiKey?: string;
  llmBaseUrl: string;
  llmApiKey?: string;
  llmModel: string;
  llmFallbackBaseUrl?: string;
  llmFallbackApiKey?: string;
  llmFallbackModel?: string;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment: ${issues}`);
  }
  const e = parsed.data;
  return {
    port: e.PORT,
    host: e.HOST,
    mock: e.MOCK_PROVIDERS,
    devOpenProviders: e.DEV_OPEN_PROVIDERS,
    trustedProxyHops: e.TRUSTED_PROXY_HOPS,
    llmBaseUrl: e.LLM_BASE_URL,
    llmModel: e.LLM_MODEL,
    ...(e.DATA_DIR ? { dataDir: e.DATA_DIR } : {}),
    ...(e.ORS_API_KEY ? { orsApiKey: e.ORS_API_KEY } : {}),
    ...(e.LLM_API_KEY ? { llmApiKey: e.LLM_API_KEY } : {}),
    ...(e.LLM_FALLBACK_BASE_URL ? { llmFallbackBaseUrl: e.LLM_FALLBACK_BASE_URL } : {}),
    ...(e.LLM_FALLBACK_API_KEY ? { llmFallbackApiKey: e.LLM_FALLBACK_API_KEY } : {}),
    ...(e.LLM_FALLBACK_MODEL ? { llmFallbackModel: e.LLM_FALLBACK_MODEL } : {}),
  };
}

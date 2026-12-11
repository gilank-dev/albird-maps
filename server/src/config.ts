import { z } from "zod";

const EnvSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  HOST: z.string().default("127.0.0.1"),
  MOCK_PROVIDERS: z
    .enum(["0", "1"])
    .default("1")
    .transform((v) => v === "1"),
});

export type Config = {
  port: number;
  host: string;
  mock: boolean;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment: ${issues}`);
  }
  const e = parsed.data;
  return { port: e.PORT, host: e.HOST, mock: e.MOCK_PROVIDERS };
}

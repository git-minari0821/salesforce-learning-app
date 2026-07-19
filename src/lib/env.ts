import { z } from "zod";

const emptyStringToUndefined = z.literal("").transform(() => undefined);
const optionalUrl = z.union([z.url(), emptyStringToUndefined]).optional();
const optionalString = z
  .union([z.string().min(1), emptyStringToUndefined])
  .optional();
const optionalNonNegativeNumber = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  z.coerce.number().nonnegative().optional(),
);

export const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.url(),
  DIRECT_URL: z.url(),
  AUTH_SECRET: z.string().min(32),
  AUTH_TRUST_HOST: z.enum(["true", "false"]).default("true"),
  AUTH_GOOGLE_ID: optionalString,
  AUTH_GOOGLE_SECRET: optionalString,
  APP_TIMEZONE: z.string().default("Asia/Tokyo"),
  ADMIN_EMAILS: z.string().default(""),
  OPENAI_API_KEY: optionalString,
  OPENAI_MODEL: optionalString,
  OPENAI_INPUT_COST_PER_1M: optionalNonNegativeNumber,
  OPENAI_OUTPUT_COST_PER_1M: optionalNonNegativeNumber,
  OPENAI_CACHED_INPUT_COST_PER_1M: optionalNonNegativeNumber,
  UPSTASH_REDIS_REST_URL: optionalUrl,
  UPSTASH_REDIS_REST_TOKEN: optionalString,
  SENTRY_DSN: optionalUrl,
});

export const clientEnvSchema = z.object({ NEXT_PUBLIC_APP_URL: z.url() });

export function parseServerEnv(env: NodeJS.ProcessEnv = process.env) {
  return serverEnvSchema.parse(env);
}

export function parseClientEnv(env: NodeJS.ProcessEnv = process.env) {
  return clientEnvSchema.parse(env);
}

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;

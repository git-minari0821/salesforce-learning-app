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
  STRIPE_SECRET_KEY: optionalString,
  STRIPE_WEBHOOK_SECRET: optionalString,
  STRIPE_PRO_MONTHLY_PRICE_ID: optionalString,
  STRIPE_CHECKOUT_SUCCESS_URL: optionalUrl,
  STRIPE_CHECKOUT_CANCEL_URL: optionalUrl,
  STRIPE_CUSTOMER_PORTAL_RETURN_URL: optionalUrl,
  BILLING_ENFORCEMENT_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url(),
  NEXT_PUBLIC_GA_MEASUREMENT_ID: optionalString,
  NEXT_PUBLIC_CLARITY_PROJECT_ID: optionalString,
  NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: optionalString,
  NEXT_PUBLIC_ANALYTICS_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  NEXT_PUBLIC_ANALYTICS_ENVIRONMENT: z
    .enum(["disabled", "development", "preview", "production"])
    .default("disabled"),
});

export function parseServerEnv(env: NodeJS.ProcessEnv = process.env) {
  return serverEnvSchema.parse(env);
}

export function parseClientEnv(env: NodeJS.ProcessEnv = process.env) {
  return clientEnvSchema.parse(env);
}

type EnvLike = Record<string, string | undefined>;

/**
 * Vercel Production の build 時だけ検証する必須条件。
 * build を失敗させることで、既存の正常デプロイを公開したまま設定漏れを止める。
 * 戻り値は不足している環境変数名（値は含めない）。
 */
export function findMissingProductionRequirements(
  env: EnvLike = process.env,
): string[] {
  if (env.VERCEL_ENV !== "production") return [];
  const required = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"];
  return required.filter((name) => !env[name]?.trim());
}

export function assertProductionBuildRequirements(env: EnvLike = process.env) {
  const missing = findMissingProductionRequirements(env);
  if (missing.length > 0)
    throw new Error(
      `Production build requires shared rate limit store. Missing: ${missing.join(", ")}`,
    );
}

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;

import { z } from "zod";

const emptyToUndefined = z.literal("").transform(() => undefined);
const optionalString = z
  .union([z.string().min(1), emptyToUndefined])
  .optional();
const optionalUrl = z.union([z.url(), emptyToUndefined]).optional();
const optionalNumber = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  z.coerce.number().nonnegative().optional(),
);

export const serverEnvSchema = z.object({
  DATABASE_URL: optionalUrl,
  DIRECT_URL: optionalUrl,
  AUTH_SECRET: optionalString,
  AUTH_TRUST_HOST: z.enum(["true", "false"]).default("true"),
  AUTH_GOOGLE_ID: optionalString,
  AUTH_GOOGLE_SECRET: optionalString,
  ADMIN_EMAILS: z.string().default(""),
  APP_NAME: z.string().default("MTWorks SaaS Starter"),
  APP_TIMEZONE: z.string().default("Asia/Tokyo"),
  OPENAI_API_KEY: optionalString,
  OPENAI_MODEL: optionalString,
  OPENAI_INPUT_COST_PER_1M: optionalNumber,
  OPENAI_OUTPUT_COST_PER_1M: optionalNumber,
  STRIPE_SECRET_KEY: optionalString,
  STRIPE_WEBHOOK_SECRET: optionalString,
  STRIPE_PRO_MONTHLY_PRICE_ID: optionalString,
  STRIPE_CHECKOUT_SUCCESS_URL: optionalUrl,
  STRIPE_CHECKOUT_CANCEL_URL: optionalUrl,
  STRIPE_CUSTOMER_PORTAL_RETURN_URL: optionalUrl,
  PRO_PLAN_NAME: z.string().default("Pro"),
  PRO_PLAN_DISPLAY_PRICE_JPY: z.coerce.number().int().positive().default(980),
  BILLING_ENFORCEMENT_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: optionalUrl,
});

export function getServerEnv(
  source: Record<string, string | undefined> = process.env,
) {
  return serverEnvSchema.parse(source);
}

export function getClientEnv(
  source: Record<string, string | undefined> = process.env,
) {
  return clientEnvSchema.parse(source);
}

export function getAppConfig(
  source: Record<string, string | undefined> = process.env,
) {
  const server = getServerEnv(source);
  const client = getClientEnv(source);
  return {
    name: server.APP_NAME,
    timezone: server.APP_TIMEZONE,
    url: client.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  };
}

export function isAuthConfigured(
  source: Record<string, string | undefined> = process.env,
) {
  const env = getServerEnv(source);
  return Boolean(
    env.AUTH_SECRET && env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET,
  );
}

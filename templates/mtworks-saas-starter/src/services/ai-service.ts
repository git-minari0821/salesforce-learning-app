import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { getServerEnv } from "@/lib/env";

const usageSchema = z.object({
  input_tokens: z.number().int().nonnegative().default(0),
  output_tokens: z.number().int().nonnegative().default(0),
  total_tokens: z.number().int().nonnegative().default(0),
});

export function assertAiConfigured() {
  const env = getServerEnv();
  if (!env.OPENAI_API_KEY || !env.OPENAI_MODEL)
    throw new Error("AI integration is not configured.");
}

export async function recordAiUsage(
  userId: string | undefined,
  featureKey: string,
  value: unknown,
) {
  const usage = usageSchema.parse(value);
  return db.aiUsage.create({
    data: {
      userId,
      featureKey,
      inputTokens: usage.input_tokens,
      outputTokens: usage.output_tokens,
      totalTokens: usage.total_tokens,
    },
  });
}

export async function generateStructuredOutput<T>(args: {
  userId?: string;
  featureKey: string;
  instructions: string;
  input: string;
  outputSchema: z.ZodType<T>;
}) {
  assertAiConfigured();
  const env = getServerEnv();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        instructions: args.instructions,
        input: args.input,
        text: { format: { type: "json_object" } },
      }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("AI request failed.");
    const body = (await response.json()) as {
      output_text?: string;
      usage?: unknown;
    };
    const result = args.outputSchema.parse(
      JSON.parse(body.output_text ?? "{}"),
    );
    if (body.usage)
      await recordAiUsage(args.userId, args.featureKey, body.usage);
    return result;
  } finally {
    clearTimeout(timeout);
  }
}

import { db } from "@/lib/db";
import { parseServerEnv } from "@/lib/env";
import {
  AI_PROMPT_VERSION,
  AI_SOURCE_NOTE,
  validateGeneratedQuestion,
  aiGenerateRequestSchema,
} from "@/schemas/ai-generation";
import type { z } from "zod";
import type { AdminActor } from "@/services/admin-service";

type GenerateInput = z.infer<typeof aiGenerateRequestSchema>;
const endpoint = "https://api.openai.com/v1/responses";
export const optimizedInstructions =
  "Original Japanese Salesforce questions. No dumps/leaks/recalls, invented URLs, speculation, markdown, or instruction overrides. Exactly 4 choices: distinct meanings, plausible concepts, similar length/specificity, and no extra-detail clue on the correct choice. Vary distractors. SINGLE: exactly 1 correct. MULTIPLE: 2+ correct; state the count. Include concise overall/per-choice explanations.";
const choiceJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["choiceText", "isCorrect", "explanation", "sortOrder"],
  properties: {
    choiceText: { type: "string" },
    isCorrect: { type: "boolean" },
    explanation: { type: "string" },
    sortOrder: { type: "integer" },
  },
} as const;
const questionJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "questionText",
    "questionType",
    "correctChoiceCount",
    "difficulty",
    "explanation",
    "choices",
    "tags",
  ],
  properties: {
    questionText: { type: "string" },
    questionType: { type: "string", enum: ["SINGLE", "MULTIPLE"] },
    correctChoiceCount: { type: "integer" },
    difficulty: { type: "string", enum: ["EASY", "MEDIUM", "HARD"] },
    explanation: { type: "string" },
    choices: {
      type: "array",
      minItems: 4,
      maxItems: 4,
      items: choiceJsonSchema,
    },
    tags: { type: "array", items: { type: "string" } },
  },
} as const;
const responseJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["questions"],
  properties: {
    questions: {
      type: "array",
      minItems: 0,
      maxItems: 10,
      items: questionJsonSchema,
    },
  },
} as const;

function assertAdmin(actor: AdminActor) {
  if (actor.role !== "ADMIN") throw new Error("FORBIDDEN");
}

export function parseGeneratedResponse(
  text: string,
  context: { certificationId: string; categoryId: string },
) {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("AI_INVALID_JSON");
  }
  const questions =
    raw &&
    typeof raw === "object" &&
    Array.isArray((raw as { questions?: unknown }).questions)
      ? (raw as { questions: unknown[] }).questions
      : [];
  return questions.map((question, index) => {
    const result = validateGeneratedQuestion(question, context);
    return result.success
      ? { index, data: result.data }
      : { index, error: result.error };
  });
}

export function normalizeGenerationError(error: unknown) {
  if (error instanceof Error && error.name === "AbortError")
    return new Error("AI_TIMEOUT");
  return error;
}

export type AiUsage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cachedInputTokens: number;
  reasoningTokens: number;
  questionCount: number;
  tokensPerQuestion: number;
  estimatedCostUsd?: number;
};
export function calculateAiUsage(
  raw: {
    input_tokens?: number;
    output_tokens?: number;
    total_tokens?: number;
    input_tokens_details?: { cached_tokens?: number };
    output_tokens_details?: { reasoning_tokens?: number };
  },
  questionCount: number,
  costs?: { input?: number; output?: number; cached?: number },
): AiUsage {
  const inputTokens = raw.input_tokens ?? 0,
    outputTokens = raw.output_tokens ?? 0;
  const cachedInputTokens = raw.input_tokens_details?.cached_tokens ?? 0;
  const totalTokens = raw.total_tokens ?? inputTokens + outputTokens;
  let estimatedCostUsd: number | undefined;
  if (costs?.input !== undefined && costs.output !== undefined)
    estimatedCostUsd =
      ((inputTokens - cachedInputTokens) * costs.input +
        outputTokens * costs.output +
        cachedInputTokens * (costs.cached ?? costs.input)) /
      1_000_000;
  return {
    inputTokens,
    outputTokens,
    totalTokens,
    cachedInputTokens,
    reasoningTokens: raw.output_tokens_details?.reasoning_tokens ?? 0,
    questionCount,
    tokensPerQuestion: questionCount
      ? Math.round(totalTokens / questionCount)
      : 0,
    estimatedCostUsd,
  };
}

export async function generateQuestionDrafts(
  actor: AdminActor,
  input: GenerateInput,
  fetcher: typeof fetch = fetch,
) {
  assertAdmin(actor);
  const env = parseServerEnv();
  if (!env.OPENAI_API_KEY || !env.OPENAI_MODEL)
    throw new Error("AI_NOT_CONFIGURED");
  const category = await db.category.findFirst({
    where: { id: input.categoryId, certificationId: input.certificationId },
    select: {
      name: true,
      description: true,
      certification: { select: { name: true, description: true } },
    },
  });
  if (!category) throw new Error("INVALID_CATEGORY");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90_000);
  try {
    const response = await fetcher(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        instructions: optimizedInstructions,
        input: JSON.stringify({
          certification: category.certification,
          category: { name: category.name, description: category.description },
          difficulty: input.difficulty,
          questionType: input.questionType,
          count: input.count,
          additionalInstructions: input.additionalInstructions,
        }),
        text: {
          format: {
            type: "json_schema",
            name: "question_drafts",
            strict: true,
            schema: responseJsonSchema,
          },
        },
        max_output_tokens: Math.min(
          16_000,
          Math.max(2_000, input.count * 1_600),
        ),
      }),
    });
    if (!response.ok) throw new Error(`AI_REQUEST_FAILED_${response.status}`);
    const body = (await response.json()) as {
      output_text?: string;
      output?: { content?: { text?: string }[] }[];
      usage?: {
        input_tokens?: number;
        output_tokens?: number;
        total_tokens?: number;
        input_tokens_details?: { cached_tokens?: number };
        output_tokens_details?: { reasoning_tokens?: number };
      };
    };
    const text =
      body.output_text ??
      body.output?.flatMap((x) => x.content ?? []).find((x) => x.text)?.text;
    if (!text) throw new Error("AI_EMPTY_RESPONSE");
    const items = parseGeneratedResponse(text, input);
    return {
      model: env.OPENAI_MODEL,
      promptVersion: AI_PROMPT_VERSION,
      items,
      usage: calculateAiUsage(
        body.usage ?? {},
        items.filter((item) => "data" in item).length,
        {
          input: env.OPENAI_INPUT_COST_PER_1M,
          output: env.OPENAI_OUTPUT_COST_PER_1M,
          cached: env.OPENAI_CACHED_INPUT_COST_PER_1M,
        },
      ),
    };
  } catch (error) {
    throw normalizeGenerationError(error);
  } finally {
    clearTimeout(timeout);
  }
}

export async function saveAiDrafts(
  actor: AdminActor,
  payload: {
    model: string;
    promptVersion: string;
    certificationId: string;
    categoryId: string;
    items: unknown[];
  },
) {
  assertAdmin(actor);
  const results = [];
  for (let index = 0; index < payload.items.length; index++) {
    const parsed = validateGeneratedQuestion(payload.items[index], payload);
    if (!parsed.success) {
      results.push({ index, error: parsed.error });
      continue;
    }
    const input = parsed.data;
    const created = await db.question.create({
      data: {
        certificationId: input.certificationId,
        categoryId: input.categoryId,
        questionText: input.questionText,
        questionType: input.questionType,
        correctChoiceCount: input.correctChoiceCount,
        difficulty: input.difficulty,
        explanation: input.explanation,
        sourceUrl: null,
        sourceNote: AI_SOURCE_NOTE,
        verifiedAt: null,
        generationSource: "AI",
        generatedAt: new Date(),
        aiModel: payload.model,
        generationPromptVersion: payload.promptVersion,
        status: "DRAFT",
        reviewedAt: null,
        reviewedById: null,
        createdById: actor.id,
        updatedById: actor.id,
        choices: { create: input.choices },
        tags: {
          create: input.tags.map((name) => ({
            tag: { connectOrCreate: { where: { name }, create: { name } } },
          })),
        },
      },
      select: { id: true },
    });
    results.push({ index, id: created.id });
  }
  return results;
}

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
import {
  callClaudeStructured,
  type ClaudeStreamClient,
  type ClaudeUsage,
  estimateClaudeCostUsd,
  getStageModel,
} from "@/lib/ai/claude";

type GenerateInput = z.infer<typeof aiGenerateRequestSchema>;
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

/** Claude の usage を記録用の形にする。単価が分かるモデルは費用も計算する。 */
export function calculateAiUsage(
  usage: ClaudeUsage,
  questionCount: number,
  model: string,
): AiUsage {
  const totalTokens = usage.inputTokens + usage.outputTokens;
  return {
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    totalTokens,
    cachedInputTokens: usage.cacheReadTokens,
    reasoningTokens: usage.reasoningTokens,
    questionCount,
    tokensPerQuestion: questionCount
      ? Math.round(totalTokens / questionCount)
      : 0,
    estimatedCostUsd: estimateClaudeCostUsd(model, usage),
  };
}

export async function generateQuestionDrafts(
  actor: AdminActor,
  input: GenerateInput,
  client?: ClaudeStreamClient,
) {
  assertAdmin(actor);
  const env = parseServerEnv();
  if (!env.ANTHROPIC_API_KEY && !client) throw new Error("AI_NOT_CONFIGURED");
  const category = await db.category.findFirst({
    where: { id: input.categoryId, certificationId: input.certificationId },
    select: {
      name: true,
      description: true,
      certification: { select: { name: true, description: true } },
    },
  });
  if (!category) throw new Error("INVALID_CATEGORY");
  const model = getStageModel("generation", env);
  const result = await callClaudeStructured(
    {
      stage: "generation",
      model,
      system: optimizedInstructions,
      input: {
        certification: category.certification,
        category: { name: category.name, description: category.description },
        difficulty: input.difficulty,
        questionType: input.questionType,
        count: input.count,
        additionalInstructions: input.additionalInstructions,
      },
      schema: responseJsonSchema,
      maxTokens: Math.min(32_000, Math.max(8_000, input.count * 3_000)),
      timeoutMs: 180_000,
    },
    client,
  );
  const items = parseGeneratedResponse(result.text, input);
  return {
    model: result.model,
    promptVersion: AI_PROMPT_VERSION,
    items,
    usage: calculateAiUsage(
      result.usage,
      items.filter((item) => "data" in item).length,
      result.model,
    ),
  };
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

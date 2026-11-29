import { describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.DATABASE_URL = "postgresql://user:password@localhost:5432/test";
  process.env.DIRECT_URL = "postgresql://user:password@localhost:5432/test";
  process.env.AUTH_SECRET = "test-secret-that-is-at-least-32-characters";
  process.env.ANTHROPIC_API_KEY = "test-key-not-a-real-secret";
});

import {
  callClaudeStructured,
  estimateClaudeCostUsd,
  getStageModel,
  normalizeClaudeUsage,
  toClaudeSchema,
} from "./claude";

function fakeClient(message: Record<string, unknown>) {
  const stream = vi.fn((params: Record<string, unknown>) => {
    void params;
    return { finalMessage: async () => message };
  });
  return { client: { beta: { messages: { stream } } } as never, stream };
}

const baseArgs = {
  stage: "generation" as const,
  model: "claude-opus-5-5",
  system: "instructions",
  input: { plan: [1] },
  schema: { type: "object" },
  maxTokens: 32000,
  timeoutMs: 1000,
};

describe("Claude stage models", () => {
  it("uses the approved model per stage", () => {
    const env = { ANTHROPIC_MODEL: undefined } as never;
    expect(getStageModel("generation", env)).toBe("claude-opus-5-5");
    expect(getStageModel("firstReview", env)).toBe("claude-sonnet-5-5");
    expect(getStageModel("finalReview", env)).toBe("claude-opus-5-5");
  });

  it("lets ANTHROPIC_MODEL override only the generation stage", () => {
    const env = { ANTHROPIC_MODEL: "claude-sonnet-5-5" } as never;
    expect(getStageModel("generation", env)).toBe("claude-sonnet-5-5");
    expect(getStageModel("finalReview", env)).toBe("claude-opus-5-5");
  });
});

describe("Claude usage and cost", () => {
  it("counts cache reads/writes as input and thinking as output", () => {
    const usage = normalizeClaudeUsage({
      input_tokens: 100,
      output_tokens: 900,
      cache_read_input_tokens: 2000,
      cache_creation_input_tokens: 500,
      output_tokens_details: { thinking_tokens: 600 },
    });
    expect(usage).toEqual({
      inputTokens: 2600,
      cacheReadTokens: 2000,
      cacheWriteTokens: 500,
      outputTokens: 900,
      reasoningTokens: 600,
    });
    // (100×$4 + 500×$4×1.25 + 2000×$0.20 + 900×$20) / 1M
    expect(estimateClaudeCostUsd("claude-opus-5-5", usage)).toBeCloseTo(0.0213);
  });

  it("returns undefined for models without a price", () => {
    expect(
      estimateClaudeCostUsd(
        "unknown",
        normalizeClaudeUsage({ input_tokens: 1, output_tokens: 1 }),
      ),
    ).toBeUndefined();
  });
});

describe("toClaudeSchema", () => {
  it("drops maxItems and clamps minItems above 1, recursively", () => {
    expect(
      toClaudeSchema({
        type: "object",
        properties: {
          questions: {
            type: "array",
            minItems: 0,
            maxItems: 10,
            items: {
              type: "object",
              properties: {
                choices: { type: "array", minItems: 4, maxItems: 4 },
                tags: { type: "array", items: { type: "string" } },
                score: { type: "integer", minimum: 0, maximum: 100 },
              },
            },
          },
        },
      }),
    ).toEqual({
      type: "object",
      properties: {
        questions: {
          type: "array",
          minItems: 0,
          items: {
            type: "object",
            properties: {
              choices: { type: "array", minItems: 1 },
              tags: { type: "array", items: { type: "string" } },
              score: { type: "integer" },
            },
          },
        },
      },
    });
  });
});

describe("callClaudeStructured", () => {
  const ok = {
    id: "msg_1",
    model: "claude-opus-5-5",
    stop_reason: "end_turn",
    content: [
      { type: "thinking", thinking: "" },
      { type: "text", text: '{"questions":[]}' },
    ],
    usage: { input_tokens: 10, output_tokens: 20 },
  };

  it("sends structured output, effort, cached system prompt and fallbacks", async () => {
    const { client, stream } = fakeClient(ok);
    const result = await callClaudeStructured(baseArgs, client);
    expect(result.text).toBe('{"questions":[]}');
    expect(result.model).toBe("claude-opus-5-5");
    const params = stream.mock.calls[0][0];
    expect(params).toMatchObject({
      model: "claude-opus-5-5",
      max_tokens: 32000,
      fallbacks: "default",
      betas: ["server-side-fallback-2026-07-01"],
      output_config: {
        effort: "high",
        format: { type: "json_schema", schema: { type: "object" } },
      },
      system: [{ cache_control: { type: "ephemeral" } }],
    });
    expect(params).not.toHaveProperty("thinking");
    expect(params).not.toHaveProperty("temperature");
  });

  it("uses medium effort for the first review", async () => {
    const { client, stream } = fakeClient(ok);
    await callClaudeStructured(
      { ...baseArgs, stage: "firstReview", model: "claude-sonnet-5-5" },
      client,
    );
    expect(stream.mock.calls[0][0]).toMatchObject({
      output_config: { effort: "medium" },
    });
  });

  it.each([
    ["refusal", "AI_REFUSED"],
    ["max_tokens", "AI_TRUNCATED"],
  ])("throws on stop_reason %s", async (stopReason, code) => {
    const { client } = fakeClient({ ...ok, stop_reason: stopReason });
    await expect(callClaudeStructured(baseArgs, client)).rejects.toThrow(code);
  });

  it("throws when no text block is returned", async () => {
    const { client } = fakeClient({ ...ok, content: [] });
    await expect(callClaudeStructured(baseArgs, client)).rejects.toThrow(
      "AI_EMPTY_RESPONSE",
    );
  });
});

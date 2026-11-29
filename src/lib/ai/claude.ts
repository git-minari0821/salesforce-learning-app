import Anthropic from "@anthropic-ai/sdk";
import { parseServerEnv } from "@/lib/env";

/**
 * 問題生成パイプライン用の Claude API クライアント（2026-11-29 に OpenAI から移行）。
 *
 * 段ごとのモデル（オーナー承認済み、DECISIONS.md 参照）:
 * - generation: 問題生成。ANTHROPIC_MODEL（既定 Claude Opus 5.5）
 * - firstReview: 生成直後の一次レビュー（形式・重複・明確さ）。Claude Sonnet 5.5
 * - finalReview: 公開判定の独立最終レビュー。Claude Opus 5.5
 */
export const DEFAULT_GENERATION_MODEL = "claude-opus-5-5";
export const FIRST_REVIEW_MODEL = "claude-sonnet-5-5";
export const FINAL_REVIEW_MODEL = "claude-opus-5-5";

export type AiStage = "generation" | "firstReview" | "finalReview";

export function getStageModel(stage: AiStage, env = parseServerEnv()) {
  if (stage === "firstReview") return FIRST_REVIEW_MODEL;
  if (stage === "finalReview") return FINAL_REVIEW_MODEL;
  return env.ANTHROPIC_MODEL ?? DEFAULT_GENERATION_MODEL;
}

/** 思考の深さ。生成と最終判定は品質重視、一次レビューは中程度。 */
export const STAGE_EFFORT: Record<AiStage, "medium" | "high"> = {
  generation: "high",
  firstReview: "medium",
  finalReview: "high",
};

/** USD / 100万トークン（Anthropic 公開価格、2026-11 時点）。キャッシュ書き込みは入力の1.25倍。 */
export const CLAUDE_PRICING: Record<
  string,
  { input: number; output: number; cacheRead: number }
> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1 },
  "claude-opus-4-8": { input: 5, output: 25, cacheRead: 0.5 },
  "claude-sonnet-5": { input: 2, output: 10, cacheRead: 0.2 },
};
const CACHE_WRITE_MULTIPLIER = 1.25;

export type ClaudeUsage = {
  /** キャッシュ分を含む入力トークンの合計。 */
  inputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  /** 思考トークンを含む出力トークン。 */
  outputTokens: number;
  reasoningTokens: number;
};

export function estimateClaudeCostUsd(model: string, usage: ClaudeUsage) {
  const price = CLAUDE_PRICING[model];
  if (!price) return undefined;
  const uncached =
    usage.inputTokens - usage.cacheReadTokens - usage.cacheWriteTokens;
  return (
    (uncached * price.input +
      usage.cacheWriteTokens * price.input * CACHE_WRITE_MULTIPLIER +
      usage.cacheReadTokens * price.cacheRead +
      usage.outputTokens * price.output) /
    1_000_000
  );
}

type RawUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  output_tokens_details?: { thinking_tokens?: number | null } | null;
};

export function normalizeClaudeUsage(raw: RawUsage): ClaudeUsage {
  const cacheReadTokens = raw.cache_read_input_tokens ?? 0;
  const cacheWriteTokens = raw.cache_creation_input_tokens ?? 0;
  return {
    inputTokens: raw.input_tokens + cacheReadTokens + cacheWriteTokens,
    cacheReadTokens,
    cacheWriteTokens,
    outputTokens: raw.output_tokens,
    reasoningTokens: raw.output_tokens_details?.thinking_tokens ?? 0,
  };
}

/**
 * Claude の構造化出力が受け付けない JSON Schema キーワードを取り除く。
 * - 配列の `maxItems`、数値の `minimum` / `maximum` 等は非対応、`minItems` は 0 / 1 のみ対応
 *   （2026-11 時点の API の 400 応答で確認）。
 * 件数・範囲の制約（選択肢は4つ、スコア0〜100 等）はプロンプトで指示し、受信後のコード検証で強制する。
 */
const UNSUPPORTED_SCHEMA_KEYWORDS = new Set([
  "maxItems",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
]);

export function toClaudeSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(toClaudeSchema);
  if (!schema || typeof schema !== "object") return schema;
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    if (UNSUPPORTED_SCHEMA_KEYWORDS.has(key)) continue;
    if (key === "minItems" && typeof value === "number" && value > 1) {
      result.minItems = 1;
      continue;
    }
    result[key] = toClaudeSchema(value);
  }
  return result;
}

let cachedClient: Anthropic | null = null;
function defaultClient() {
  const env = parseServerEnv();
  if (!env.ANTHROPIC_API_KEY) throw new Error("AI_NOT_CONFIGURED");
  cachedClient ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  return cachedClient;
}

/** テスト用に差し替えられる最小インターフェース。 */
export type ClaudeStreamClient = Pick<Anthropic, "beta">;

export type StructuredCallResult = {
  id: string;
  /** 実際に応答したモデル（拒否時のフォールバックで変わることがある）。 */
  model: string;
  text: string;
  usage: ClaudeUsage;
  estimatedCostUsd?: number;
};

/**
 * JSON Schema 形式の構造化出力で Claude を呼ぶ。
 * - 思考は adaptive（Opus 5.5 / Sonnet 5.5 の既定）、深さは effort で指定する。
 * - 出力が長くなりうるためストリーミングで受け、最終メッセージだけを使う。
 * - 安全分類器による拒否時は、サーバー側フォールバック（"default"）で別モデルが応答する。
 * - system プロンプトはキャッシュする（同じバッチ内で繰り返し使うため）。
 */
export async function callClaudeStructured(
  args: {
    stage: AiStage;
    model: string;
    system: string;
    input: unknown;
    schema: Record<string, unknown>;
    maxTokens: number;
    timeoutMs: number;
  },
  client: ClaudeStreamClient = defaultClient(),
): Promise<StructuredCallResult> {
  const stream = client.beta.messages.stream(
    {
      model: args.model,
      max_tokens: args.maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [
        {
          type: "text",
          text: args.system,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: JSON.stringify(args.input) }],
      output_config: {
        effort: STAGE_EFFORT[args.stage],
        format: {
          type: "json_schema",
          schema: toClaudeSchema(args.schema) as Record<string, unknown>,
        },
      },
    },
    { timeout: args.timeoutMs, maxRetries: 2 },
  );
  let message;
  try {
    message = await stream.finalMessage();
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError)
      throw new Error("AI_TIMEOUT");
    if (error instanceof Anthropic.RateLimitError)
      throw new Error("AI_REQUEST_FAILED_429");
    if (error instanceof Anthropic.APIError) {
      // API のエラーメッセージ（リクエスト内容の不備など）だけを記録する。キーや入力本文は出さない。
      console.error("[claude] request failed", {
        status: error.status,
        message: error.message.slice(0, 300),
      });
      throw new Error(`AI_REQUEST_FAILED_${error.status ?? "UNKNOWN"}`);
    }
    throw error;
  }
  if (message.stop_reason === "refusal") throw new Error("AI_REFUSED");
  if (message.stop_reason === "max_tokens") throw new Error("AI_TRUNCATED");
  const text = message.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("");
  if (!text) throw new Error("AI_EMPTY_RESPONSE");
  const usage = normalizeClaudeUsage(message.usage);
  return {
    id: message.id,
    model: message.model,
    text,
    usage,
    estimatedCostUsd: estimateClaudeCostUsd(message.model, usage),
  };
}

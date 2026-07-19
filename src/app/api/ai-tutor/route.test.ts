import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  rate: vi.fn(),
  start: vi.fn(),
  record: vi.fn(),
}));
vi.mock("@/lib/permissions", () => ({ getActiveActor: mocks.actor }));
vi.mock("@/lib/rate-limit", () => ({ checkTutorRateLimit: mocks.rate }));
vi.mock("@/services/ai-tutor-service", () => ({
  AiTutorError: class AiTutorError extends Error {
    constructor(public code: string) {
      super(code);
    }
  },
  startTutorStream: mocks.start,
  recordTutorUsage: mocks.record,
  extractTutorUsage: (usage: {
    input_tokens?: number;
    output_tokens?: number;
    total_tokens?: number;
  }) => ({
    inputTokens: usage.input_tokens ?? 0,
    outputTokens: usage.output_tokens ?? 0,
    totalTokens: usage.total_tokens ?? 0,
    cachedInputTokens: 0,
    reasoningTokens: 0,
  }),
  parseOpenAiSseEvent: (block: string) => {
    const line = block.split("\n").find((item) => item.startsWith("data:"));
    return line ? JSON.parse(line.slice(5).trim()) : null;
  },
}));
import { POST } from "@/app/api/ai-tutor/route";

const request = (question = "理由を教えて") =>
  new Request("http://localhost/api/ai-tutor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answerId: "a1", questionId: "q1", question }),
  });

describe("POST /api/ai-tutor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.actor.mockResolvedValue({ id: "u1", role: "USER", isActive: true });
    mocks.rate.mockReturnValue({ allowed: true, retryAfterSeconds: 0 });
  });
  it("returns 401 when unauthenticated", async () => {
    mocks.actor.mockResolvedValue(null);
    expect((await POST(request())).status).toBe(401);
  });
  it("rejects questions over 1000 characters", async () => {
    expect((await POST(request("あ".repeat(1001)))).status).toBe(400);
    expect(mocks.start).not.toHaveBeenCalled();
  });
  it("returns 429 at the rate limit", async () => {
    mocks.rate.mockReturnValue({ allowed: false, retryAfterSeconds: 60 });
    expect((await POST(request())).status).toBe(429);
  });
  it("streams deltas and records usage after completion", async () => {
    const sse =
      'data: {"type":"response.output_text.delta","delta":"## 結論"}\n\ndata: {"type":"response.completed","response":{"usage":{"input_tokens":10,"output_tokens":5,"total_tokens":15}}}\n\n';
    mocks.start.mockResolvedValue({
      answerId: "a1",
      model: "model",
      response: new Response(sse),
      cancelTimeout: vi.fn(),
    });
    const response = await POST(request());
    expect(response.status).toBe(200);
    const output = await response.text();
    expect(output).toContain('"type":"delta"');
    expect(output).toContain("## 結論");
    expect(mocks.record).toHaveBeenCalledWith(
      "u1",
      "a1",
      "model",
      expect.objectContaining({ totalTokens: 15 }),
    );
    expect(output).not.toContain("secret");
  });
});

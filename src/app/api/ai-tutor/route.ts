import { getActiveActor } from "@/lib/permissions";
import { checkTutorRateLimit } from "@/lib/rate-limit";
import { aiTutorRequestSchema } from "@/schemas/ai-tutor";
import {
  AiTutorError,
  extractTutorUsage,
  parseOpenAiSseEvent,
  recordTutorUsage,
  startTutorStream,
} from "@/services/ai-tutor-service";

export const runtime = "nodejs";

const encoder = new TextEncoder();
const jsonLine = (value: unknown) =>
  encoder.encode(`${JSON.stringify(value)}\n`);

export async function POST(request: Request) {
  const actor = await getActiveActor();
  if (!actor) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = aiTutorRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return Response.json(
      { error: "INVALID_INPUT", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  const rate = await checkTutorRateLimit(actor.id);
  if (!rate.allowed)
    return Response.json(
      { error: "RATE_LIMITED", retryAfterSeconds: rate.retryAfterSeconds },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  try {
    const upstream = await startTutorStream(actor.id, parsed.data);
    const stream = new ReadableStream({
      async start(controller) {
        const reader = upstream.response.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        try {
          while (true) {
            const { done, value } = await reader.read();
            buffer += decoder.decode(value, { stream: !done });
            const blocks = buffer.split(/\r?\n\r?\n/);
            buffer = blocks.pop() ?? "";
            for (const block of blocks) {
              const event = parseOpenAiSseEvent(block);
              if (!event) continue;
              if (
                event.type === "response.output_text.delta" &&
                typeof event.delta === "string"
              )
                controller.enqueue(
                  jsonLine({ type: "delta", text: event.delta }),
                );
              if (event.type === "response.completed") {
                const response = event.response as
                  | { usage?: Parameters<typeof extractTutorUsage>[0] }
                  | undefined;
                const usage = extractTutorUsage(response?.usage);
                controller.enqueue(jsonLine({ type: "done" }));
                await recordTutorUsage(
                  actor.id,
                  upstream.answerId,
                  upstream.model,
                  usage,
                ).catch(() => {
                  console.error("AI tutor usage recording failed");
                });
              }
            }
            if (done) break;
          }
        } catch {
          controller.enqueue(
            jsonLine({ type: "error", error: "AI_STREAM_FAILED" }),
          );
        } finally {
          upstream.cancelTimeout();
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof AiTutorError) {
      const status =
        error.code === "ANSWER_NOT_FOUND"
          ? 404
          : error.code === "QUESTION_MISMATCH"
            ? 400
            : error.code === "AI_TIMEOUT"
              ? 504
              : 502;
      return Response.json({ error: error.code }, { status });
    }
    return Response.json({ error: "AI_REQUEST_FAILED" }, { status: 502 });
  }
}

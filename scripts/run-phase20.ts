import "dotenv/config";
import { db } from "../src/lib/db";
import {
  createPhase20Batch,
  getPhase20Batch,
  runPhase20Batch,
} from "../src/services/phase20-service";

async function main() {
  const emails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  const admin = await db.user.findFirst({
    where: { email: { in: emails, mode: "insensitive" }, role: "ADMIN", isActive: true },
    select: { id: true },
  });
  if (!admin) throw new Error("ACTIVE_ADMIN_REQUIRED");
  const requestedId = process.argv.find((value) => value.startsWith("--batch="))?.split("=")[1];
  const batch = requestedId
    ? await getPhase20Batch(requestedId)
    : await createPhase20Batch(admin.id);
  console.log(JSON.stringify({ batchId: batch.id, status: batch.status }));
  await runPhase20Batch(batch.id);
  const result = await getPhase20Batch(batch.id);
  console.log(
    JSON.stringify({
      batchId: result.id,
      status: result.status,
      accepted: result.acceptedCount,
      rejected: result.rejectedCount,
      duplicates: result.duplicateCount,
      supplements: result.supplementCount,
      apiCalls: result.apiCallCount,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      totalTokens: result.totalTokens,
      estimatedCostUsd: result.estimatedCostMicrosUsd / 1_000_000,
      lastErrorCode: result.lastErrorCode,
    }),
  );
}

void main().finally(() => db.$disconnect());

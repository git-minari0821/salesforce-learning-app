import "dotenv/config";
import { db } from "../src/lib/db";
import {
  createPhase23Batches,
  getPhase23Summary,
  runPhase23Batch,
} from "../src/services/phase23-service";

async function main() {
  const admin = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    select: { id: true },
  });
  const created = await createPhase23Batches(admin.id);
  for (const item of created) {
    if (!item.batch || item.batch.status === "COMPLETED") continue;
    await runPhase23Batch(item.batch.id);
  }
  const summary = await getPhase23Summary();
  console.log(
    JSON.stringify(
      summary.map((batch) => ({
        certification: batch.certification.slug,
        status: batch.status,
        targetCount: batch.targetCount,
        acceptedCount: batch.acceptedCount,
        rejectedCount: batch.rejectedCount,
        duplicateCount: batch.duplicateCount,
        supplementCount: batch.supplementCount,
        apiCallCount: batch.apiCallCount,
        maxApiCalls: batch.maxApiCalls,
        inputTokens: batch.inputTokens,
        outputTokens: batch.outputTokens,
        totalTokens: batch.totalTokens,
        estimatedCostUsd: batch.estimatedCostMicrosUsd / 1_000_000,
        lastErrorCode: batch.lastErrorCode,
      })),
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "UNKNOWN_ERROR");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

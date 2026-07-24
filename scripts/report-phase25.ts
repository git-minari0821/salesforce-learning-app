import "dotenv/config";
import { db } from "../src/lib/db";
import { getPhase25Report } from "../src/services/phase25-final-review-service";

const decisions = [
  "ACCEPTED",
  "ACCEPTED_WITH_NOTES",
  "NEEDS_REVISION",
  "ON_HOLD",
  "EXCLUDED",
] as const;

async function main() {
  const batches = await getPhase25Report();
  const report = batches.map((batch) => {
    const decisionCounts = Object.fromEntries(
      decisions.map((decision) => [
        decision,
        batch.items.filter((item) => item.decision === decision).length,
      ]),
    );
    const publishable = batch.items.filter(
      ({ decision }) =>
        decision === "ACCEPTED" || decision === "ACCEPTED_WITH_NOTES",
    );
    const categoryCounts = Object.fromEntries(
      [...new Set(publishable.map((item) => item.question.category.name))].map(
        (name) => [
          name,
          publishable.filter((item) => item.question.category.name === name)
            .length,
        ],
      ),
    );
    const difficultyCounts = Object.fromEntries(
      ["EASY", "MEDIUM", "HARD"].map((difficulty) => [
        difficulty,
        publishable.filter(
          (item) => item.question.difficulty === difficulty,
        ).length,
      ]),
    );
    const audited = batch.items.filter(
      ({ sampleDecision }) => sampleDecision !== null,
    );
    const exactMatches = audited.filter(
      ({ decision, preSampleDecision, sampleDecision }) =>
        (preSampleDecision ?? decision) === sampleDecision,
    ).length;
    const candidateMatches = audited.filter(({ sampleMatches }) => sampleMatches)
      .length;
    const seriousErrors = audited.filter(({ sampleDecision }) =>
      ["NEEDS_REVISION", "EXCLUDED"].includes(sampleDecision ?? ""),
    ).length;
    const publishCandidateMisses = audited.filter(
      ({ decision, preSampleDecision, sampleDecision }) =>
        ["ACCEPTED", "ACCEPTED_WITH_NOTES"].includes(
          preSampleDecision ?? decision ?? "",
        ) &&
        ["NEEDS_REVISION", "EXCLUDED"].includes(sampleDecision ?? ""),
    ).length;
    const reasonCounts = new Map<string, number>();
    const failedDimensions = new Map<string, number>();
    for (const item of batch.items)
      for (const reason of (item.reasons as string[] | null) ?? [])
        reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
    for (const item of batch.items) {
      if (
        item.decision !== "NEEDS_REVISION" &&
        item.decision !== "EXCLUDED"
      )
        continue;
      for (const [dimension, passed] of Object.entries(
        (item.dimensions as Record<string, boolean> | null) ?? {},
      ))
        if (!passed)
          failedDimensions.set(
            dimension,
            (failedDimensions.get(dimension) ?? 0) + 1,
          );
    }
    return {
      certification: batch.certification.slug,
      status: batch.status,
      target: batch.targetCount,
      completed: batch.completedCount,
      decisions: decisionCounts,
      publishCandidateCount: publishable.length,
      existingPublished: batch.certification._count.questions,
      projectedPublished:
        batch.certification._count.questions + publishable.length,
      shortageTo120: Math.max(
        0,
        120 - batch.certification._count.questions - publishable.length,
      ),
      categoryCounts,
      difficultyCounts,
      sample: {
        count: audited.length,
        exactAgreementPercent: audited.length
          ? Math.round((exactMatches / audited.length) * 1000) / 10
          : null,
        publishCandidateAgreementPercent: audited.length
          ? Math.round((candidateMatches / audited.length) * 1000) / 10
          : null,
        seriousErrorCount: seriousErrors,
        publishCandidateCriticalMissCount: publishCandidateMisses,
      },
      usage: {
        calls: batch.apiCallCount,
        inputTokens: batch.inputTokens,
        outputTokens: batch.outputTokens,
        totalTokens: batch.totalTokens,
        estimatedCostUsd: batch.estimatedCostMicrosUsd / 1_000_000,
      },
      topReasons: [...reasonCounts]
        .sort((left, right) => right[1] - left[1])
        .slice(0, 12),
      failedDimensions: [...failedDimensions].sort(
        (left, right) => right[1] - left[1],
      ),
      lastErrorCode: batch.lastErrorCode,
    };
  });
  console.log(JSON.stringify(report, null, 2));
  console.log(
    JSON.stringify({
      totals: {
        calls: report.reduce((sum, item) => sum + item.usage.calls, 0),
        inputTokens: report.reduce(
          (sum, item) => sum + item.usage.inputTokens,
          0,
        ),
        outputTokens: report.reduce(
          (sum, item) => sum + item.usage.outputTokens,
          0,
        ),
        totalTokens: report.reduce(
          (sum, item) => sum + item.usage.totalTokens,
          0,
        ),
        estimatedCostUsd: report.reduce(
          (sum, item) => sum + item.usage.estimatedCostUsd,
          0,
        ),
      },
    }),
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "REPORT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

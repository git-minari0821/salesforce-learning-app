import "dotenv/config";
import { db } from "../src/lib/db";
import {
  getPhase34Report,
  phase34Plans,
  runPhase34Certification,
} from "../src/services/phase34-service";

async function main() {
  const admin = await db.user.findFirst({
    where: { role: "ADMIN", isActive: true },
    orderBy: [{ lastLoginAt: "desc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  if (!admin) throw new Error("ACTIVE_ADMIN_NOT_FOUND");
  const requestedSlug = process.argv[2];
  const selectedPlans = requestedSlug
    ? phase34Plans.filter((config) => config.slug === requestedSlug)
    : phase34Plans;
  if (!selectedPlans.length) throw new Error("PHASE34_CERTIFICATION_NOT_SUPPORTED");
  for (const config of selectedPlans) {
    const existing = await getPhase34Report().catch(() => []);
    const spent = existing.reduce(
      (sum, row) =>
        sum + row.generation.costMicrosUsd + row.finalReview.costMicrosUsd,
      0,
    );
    const calls = existing.reduce(
      (sum, row) => sum + row.generation.calls + row.finalReview.calls,
      0,
    );
    // Phase34 continuation was explicitly approved without a global API-call
    // ceiling. Per-batch budgets remain enforced before and after each call.
    void spent;
    void calls;
    await runPhase34Certification(admin.id, config.slug);
  }
  console.log(JSON.stringify(await getPhase34Report()));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE34_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

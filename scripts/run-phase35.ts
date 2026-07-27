import "dotenv/config";
import { db } from "../src/lib/db";
import { phase35Plans, runPhase35Certification } from "../src/services/phase35-service";

async function main() {
  const admin = await db.user.findFirst({ where: { role: "ADMIN", isActive: true }, orderBy: { lastLoginAt: "desc" }, select: { id: true } });
  if (!admin) throw new Error("ACTIVE_ADMIN_NOT_FOUND");
  const requested = process.argv[2];
  const plans = requested ? phase35Plans.filter((item) => item.slug === requested) : phase35Plans;
  if (!plans.length) throw new Error("UNKNOWN_CERTIFICATION");
  for (const plan of plans) {
    const result = await runPhase35Certification(admin.id, plan.slug);
    console.log(JSON.stringify({ slug: plan.slug, accepted: result.acceptedCount, status: result.status }));
  }
}
main().catch((error) => { console.error(error instanceof Error ? error.message : "PHASE35_FAILED"); process.exitCode = 1; }).finally(() => db.$disconnect());

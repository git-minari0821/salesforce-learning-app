import "dotenv/config";
import { db } from "../src/lib/db";
import { phase36Plans, runPhase36 } from "../src/services/phase36-service";
async function main() {
  const slug = process.argv[2];
  const admin = await db.user.findFirst({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  if (!admin) throw new Error("ACTIVE_ADMIN_NOT_FOUND");
  const plans = slug
    ? phase36Plans.filter((x) => x.slug === slug)
    : phase36Plans;
  if (!plans.length) throw new Error("UNKNOWN_CERTIFICATION");
  for (const plan of plans) {
    await runPhase36(admin.id, plan.slug);
    console.log(JSON.stringify({ slug: plan.slug, completed: true }));
  }
}
main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : "PHASE36_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

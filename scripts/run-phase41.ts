import "dotenv/config";
import { db } from "../src/lib/db";
import { phase41Plans, runPhase41 } from "../src/services/phase41-service";

async function main() {
const slug = process.argv[2];
const plan = phase41Plans.find((item) => item.slug === slug);
if (!plan) throw new Error("INVALID_SLUG");
const admin = await db.user.findFirstOrThrow({
  where: { role: "ADMIN", isActive: true },
  orderBy: { lastLoginAt: "desc" },
  select: { id: true },
});
await runPhase41(admin.id, plan.slug);
}
main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE41_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

import "dotenv/config";
import { db } from "../src/lib/db";
import {
  phase41Plans,
  supplementPhase41,
} from "../src/services/phase41-service";

async function main() {
const slug = process.argv[2];
const count = Number(process.argv[3]);
const plan = phase41Plans.find((item) => item.slug === slug);
if (!plan || !Number.isInteger(count) || count < 1 || count > 60)
  throw new Error("INVALID_ARGUMENT");
const admin = await db.user.findFirstOrThrow({
  where: { role: "ADMIN", isActive: true },
  orderBy: { lastLoginAt: "desc" },
  select: { id: true },
});
await supplementPhase41(admin.id, plan.slug, count);
}
main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE41_SUPPLEMENT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

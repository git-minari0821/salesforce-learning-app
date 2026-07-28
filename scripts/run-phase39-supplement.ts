import "dotenv/config";
import { db } from "../src/lib/db";
import {
  phase39Plans,
  supplementPhase39,
} from "../src/services/phase39-service";

async function main() {
  const slug = process.argv[2];
  const count = Number(process.argv[3]);
  const plan = phase39Plans.find((item) => item.slug === slug);
  if (!plan || !Number.isInteger(count) || count < 1)
    throw new Error("INVALID_ARGUMENTS");
  const admin = await db.user.findFirstOrThrow({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  await supplementPhase39(admin.id, plan.slug, count);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "SUPPLEMENT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

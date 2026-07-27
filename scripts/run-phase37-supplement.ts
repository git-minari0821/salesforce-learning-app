import "dotenv/config";

import { db } from "../src/lib/db";
import {
  phase37Plans,
  supplementPhase37,
} from "../src/services/phase37-service";

async function main() {
  const slug = process.argv[2];
  const count = Number(process.argv[3]);
  const plan = phase37Plans.find((item) => item.slug === slug);
  if (!plan || !Number.isInteger(count) || count < 1 || count > 50)
    throw new Error("INVALID_ARGUMENTS");
  const admin = await db.user.findFirst({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  if (!admin) throw new Error("ACTIVE_ADMIN_NOT_FOUND");
  await supplementPhase37(admin.id, plan.slug, count);
  console.log(JSON.stringify({ slug, count }));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "SUPPLEMENT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

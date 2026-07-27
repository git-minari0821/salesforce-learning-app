import "dotenv/config";
import { db } from "../src/lib/db";
import { supplementPhase36 } from "../src/services/phase36-service";
async function main() {
  const slug = process.argv[2] as Parameters<typeof supplementPhase36>[1];
  const count = Number(process.argv[3]);
  const admin = await db.user.findFirst({
    where: { role: "ADMIN", isActive: true },
    orderBy: { lastLoginAt: "desc" },
    select: { id: true },
  });
  if (!admin || !slug || !Number.isInteger(count) || count < 1)
    throw new Error("INVALID_ARGUMENTS");
  await supplementPhase36(admin.id, slug, count);
  console.log(JSON.stringify({ slug, count }));
}
main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : "SUPPLEMENT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

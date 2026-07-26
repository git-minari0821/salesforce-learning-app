import "dotenv/config";
import { db } from "../src/lib/db";
import { runPhase34Supplement } from "../src/services/phase34-service";

async function main() {
  const slug = process.argv[2] as
    | "salesforce-certified-platform-foundations"
    | "salesforce-certified-platform-administrator-ii";
  const count = Number(process.argv[3] ?? "20");
  if (!slug || !Number.isInteger(count) || count < 1 || count > 20)
    throw new Error("INVALID_SUPPLEMENT_ARGUMENTS");
  const admin = await db.user.findFirst({
    where: { role: "ADMIN", isActive: true },
    orderBy: [{ lastLoginAt: "desc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  if (!admin) throw new Error("ACTIVE_ADMIN_NOT_FOUND");
  await runPhase34Supplement(admin.id, slug, count);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "SUPPLEMENT_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

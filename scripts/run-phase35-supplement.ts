import "dotenv/config";
import { db } from "../src/lib/db";
import { runPhase35Supplement } from "../src/services/phase35-service";

async function main() {
  const slug = process.argv[2] as "salesforce-certified-platform-developer-ii" | "salesforce-certified-javascript-developer-i";
  const count = Number(process.argv[3]);
  if (!slug || !Number.isInteger(count) || count < 1) throw new Error("INVALID_ARGUMENTS");
  const admin = await db.user.findFirst({ where: { role: "ADMIN", isActive: true }, orderBy: { lastLoginAt: "desc" }, select: { id: true } });
  if (!admin) throw new Error("ACTIVE_ADMIN_NOT_FOUND");
  await runPhase35Supplement(admin.id, slug, count);
  console.log(JSON.stringify({ slug, supplementRequested: count }));
}
main().catch((error) => { console.error(error instanceof Error ? error.message : "PHASE35_SUPPLEMENT_FAILED"); process.exitCode = 1; }).finally(() => db.$disconnect());

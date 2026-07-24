import "dotenv/config";
import { db } from "../src/lib/db";
import { runPhase26_5 } from "../src/services/phase26-5-supplement-service";

async function main() {
  const emails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const admin = await db.user.findFirst({
    where: {
      role: "ADMIN",
      isActive: true,
      email: { in: emails, mode: "insensitive" },
    },
    select: { id: true },
  });
  if (!admin) throw new Error("ACTIVE_ADMIN_NOT_FOUND");
  await runPhase26_5(admin.id);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "PHASE26_5_FAILED");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

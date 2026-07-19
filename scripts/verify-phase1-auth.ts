import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not configured");

const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  let user = null;
  const attempts = process.argv.includes("--wait") ? 30 : 1;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    user = await prisma.user.findFirst({
      where: { email: { in: adminEmails, mode: "insensitive" } },
      select: { id: true, role: true, accounts: { select: { provider: true } } },
      orderBy: { createdAt: "desc" },
    });
    if (user) break;
    await new Promise((resolve) => setTimeout(resolve, 2_000));
  }

  if (!user) {
    console.log("ADMIN_USER_NOT_FOUND");
    process.exitCode = 2;
  } else {
    console.log(`ADMIN_USER_FOUND role=${user.role}`);
    console.log(
      `GOOGLE_ACCOUNT_LINKED=${user.accounts.some(({ provider }) => provider === "google")}`,
    );
  }
}

main().finally(() => prisma.$disconnect());

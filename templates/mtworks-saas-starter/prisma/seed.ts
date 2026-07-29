import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.log("DATABASE_URL is not configured. Seed was skipped safely.");
    return;
  }

  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  console.log(
    "No business data is seeded. Sign in once, then follow README to assign the initial ADMIN role.",
  );
  await db.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Seed failed.");
  process.exitCode = 1;
});

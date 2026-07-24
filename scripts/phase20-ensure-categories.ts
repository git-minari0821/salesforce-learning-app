import "dotenv/config";
import { db } from "../src/lib/db";

const additions = [
  ["data-analytics-management", "Data and Analytics Management", 6],
  ["automation", "Automation", 7],
  ["agentforce", "Agentforce", 8],
] as const;

async function main() {
  const certification = await db.certification.findUniqueOrThrow({
    where: { slug: "salesforce-certified-administrator" },
    select: { id: true },
  });
  let created = 0;
  for (const [slug, name, sortOrder] of additions) {
    const exists = await db.category.findUnique({
      where: { certificationId_slug: { certificationId: certification.id, slug } },
      select: { id: true },
    });
    if (exists) continue;
    await db.category.create({
      data: {
        certificationId: certification.id,
        slug,
        name,
        description: `${name}のSalesforce Administrator試験範囲`,
        sortOrder,
        isPublished: true,
      },
    });
    created++;
  }
  console.log(JSON.stringify({ created }));
}

void main().finally(() => db.$disconnect());

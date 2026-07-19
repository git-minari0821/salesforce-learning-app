import "dotenv/config";
import { chromium } from "@playwright/test";
import { db } from "../src/lib/db";

async function main() {
  const emails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const authSession = await db.session.findFirst({
    where: {
      user: { email: { in: emails, mode: "insensitive" } },
      expires: { gt: new Date() },
    },
    orderBy: { expires: "desc" },
    select: { sessionToken: true },
  });
  const sample = await db.answer.findFirst({
    where: { user: { email: { in: emails, mode: "insensitive" } } },
    select: {
      isCorrect: true,
      question: {
        select: {
          certificationId: true,
          categoryId: true,
        },
      },
    },
  });
  if (!authSession || !sample)
    throw new Error("Phase 4 browser data is missing");
  const browser = await chromium.launch({ headless: true });
  try {
    for (const viewport of [
      { name: "mobile", width: 375, height: 812 },
      { name: "desktop", width: 1280, height: 900 },
    ]) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      });
      await context.addCookies([
        {
          name: "authjs.session-token",
          value: authSession.sessionToken,
          domain: "localhost",
          path: "/",
          httpOnly: true,
          sameSite: "Lax",
        },
      ]);
      const page = await context.newPage();
      for (const route of ["dashboard", "history"] as const) {
        const url =
          route === "dashboard"
            ? "http://localhost:3000/dashboard"
            : `http://localhost:3000/history?period=90&certificationId=${sample.question.certificationId}&categoryId=${sample.question.categoryId}&result=${sample.isCorrect ? "correct" : "incorrect"}&page=1`;
        const response = await page.goto(url, { waitUntil: "networkidle" });
        if (response?.status() !== 200)
          throw new Error(
            `${viewport.name} ${route} returned ${response?.status()}`,
          );
        const dimensions = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        if (dimensions.scrollWidth > dimensions.clientWidth)
          throw new Error(`${viewport.name} ${route} has horizontal overflow`);
        if (route === "history") {
          for (const select of await page.locator("select").all()) {
            const box = await select.boundingBox();
            if (!box || box.x < 0 || box.x + box.width > viewport.width)
              throw new Error(`${viewport.name} history filter overflows`);
          }
          const query = new URL(page.url()).searchParams;
          for (const key of [
            "period",
            "certificationId",
            "categoryId",
            "result",
            "page",
          ])
            if (!query.has(key)) throw new Error(`History lost ${key}`);
        }
        await page.screenshot({
          path: `test-results/phase4-${route}-${viewport.name}.png`,
          fullPage: true,
        });
        console.log(
          `${viewport.name.toUpperCase()}_${route.toUpperCase()} overflow=false`,
        );
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().finally(() => db.$disconnect());

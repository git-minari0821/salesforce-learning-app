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
    select: { sessionToken: true, userId: true },
  });
  if (!authSession) throw new Error("Active session is missing");
  const practice = await db.practiceSession.findFirst({
    where: { userId: authSession.userId, status: "IN_PROGRESS" },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!practice) throw new Error("Practice session is missing");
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
      for (const route of [
        "favorites",
        "review",
        `practice/session/${practice.id}`,
      ]) {
        const response = await page.goto(`http://localhost:3000/${route}`, {
          waitUntil: "networkidle",
        });
        if (response?.status() !== 200)
          throw new Error(
            `${viewport.name} ${route} returned ${response?.status()}`,
          );
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        );
        if (overflow)
          throw new Error(`${viewport.name} ${route} has horizontal overflow`);
        if (route === "favorites" || route === "review") {
          const choices = page.locator("input[type=checkbox]");
          if (await choices.count()) {
            await choices.first().locator("..").click();
            const start = page.getByRole("button", {
              name: /選択した1問で演習/,
            });
            const box = await start.boundingBox();
            if (!box || box.height < 44)
              throw new Error(`${viewport.name} review button is too small`);
          }
        } else {
          const favorite = page.getByRole("button", { name: /お気に入り/ });
          const box = await favorite.boundingBox();
          if (!box || box.height < 44 || box.x + box.width > viewport.width)
            throw new Error(`${viewport.name} favorite button is invalid`);
        }
        const name = route.replaceAll("/", "-");
        await page.screenshot({
          path: `test-results/phase5-${name}-${viewport.name}.png`,
          fullPage: true,
        });
        console.log(
          `${viewport.name.toUpperCase()}_${name.toUpperCase()} overflow=false`,
        );
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().finally(() => db.$disconnect());

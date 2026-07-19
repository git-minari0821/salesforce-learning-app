import "dotenv/config";
import { randomBytes } from "node:crypto";
import { chromium } from "@playwright/test";
import { db } from "../src/lib/db";

async function main() {
  const emails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
  const adminSession = await db.session.findFirst({
    where: {
      user: { email: { in: emails, mode: "insensitive" } },
      expires: { gt: new Date() },
    },
    orderBy: { expires: "desc" },
    select: { sessionToken: true },
  });
  const outsider = await db.user.findUnique({
    where: { email: "phase3-owner-check@example.invalid" },
    select: { id: true },
  });
  if (!adminSession || !outsider) throw new Error("Sessions missing");
  const outsiderToken = randomBytes(32).toString("hex");
  await db.session.create({
    data: {
      userId: outsider.id,
      sessionToken: outsiderToken,
      expires: new Date(Date.now() + 600000),
    },
  });
  const browser = await chromium.launch({ headless: true });
  try {
    for (const viewport of [
      { name: "mobile", width: 375, height: 812 },
      { name: "tablet", width: 768, height: 900 },
      { name: "desktop", width: 1280, height: 900 },
    ]) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      });
      await context.addCookies([
        {
          name: "authjs.session-token",
          value: adminSession.sessionToken,
          domain: "localhost",
          path: "/",
          httpOnly: true,
          sameSite: "Lax",
        },
      ]);
      const page = await context.newPage();
      for (const route of [
        "admin",
        "admin/certifications",
        "admin/categories",
        "admin/questions",
        "admin/questions/new",
      ]) {
        const response = await page.goto(`http://localhost:3000/${route}`, {
          waitUntil: "networkidle",
        });
        if (response?.status() !== 200)
          throw new Error(`${viewport.name} ${route} ${response?.status()}`);
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        );
        if (overflow) throw new Error(`${viewport.name} ${route} overflow`);
        for (const button of await page.locator("main button:visible").all()) {
          const box = await button.boundingBox();
          if (box && box.height < 44)
            throw new Error(
              `${viewport.name} ${route} small button ${box.height}`,
            );
        }
        if (route === "admin/questions/new")
          for (const control of await page
            .locator(
              "main input:visible, main select:visible, main textarea:visible",
            )
            .all()) {
            const box = await control.boundingBox();
            if (!box || box.x < 0 || box.x + box.width > viewport.width)
              throw new Error(`${viewport.name} form overflow`);
          }
      }
      await page.screenshot({
        path: `test-results/phase6-admin-${viewport.name}.png`,
        fullPage: true,
      });
      console.log(
        `${viewport.name.toUpperCase()} overflow=false buttons>=44 forms=true`,
      );
      await context.close();
    }
    const context = await browser.newContext({
      viewport: { width: 375, height: 812 },
    });
    await context.addCookies([
      {
        name: "authjs.session-token",
        value: outsiderToken,
        domain: "localhost",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    const page = await context.newPage();
    await page.goto("http://localhost:3000/admin", {
      waitUntil: "networkidle",
    });
    if (!page.url().includes("/dashboard"))
      throw new Error("Non-admin page access was not rejected");
    const api = await page.request.post(
      "http://localhost:3000/api/admin/questions",
      { data: {} },
    );
    if (api.status() !== 403)
      throw new Error(`Non-admin API returned ${api.status()}`);
    console.log("NON_ADMIN_PAGE=REJECTED");
    console.log("NON_ADMIN_API=403");
    await context.close();
  } finally {
    await browser.close();
    await db.session.deleteMany({ where: { sessionToken: outsiderToken } });
  }
}
main().finally(() => db.$disconnect());

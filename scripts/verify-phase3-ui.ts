import "dotenv/config";
import { chromium } from "@playwright/test";
import { db } from "../src/lib/db";

const sessionPath = process.argv[2];
if (!sessionPath?.startsWith("/practice/session/"))
  throw new Error("Session path is required");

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
  if (!authSession) throw new Error("Active Auth.js session was not found");
  const completedSession = await db.practiceSession.findFirst({
    where: {
      user: { email: { in: emails, mode: "insensitive" } },
      status: "COMPLETED",
    },
    orderBy: { completedAt: "desc" },
    select: { id: true },
  });
  if (!completedSession) throw new Error("Completed session was not found");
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
      const response = await page.goto(`http://localhost:3000${sessionPath}`, {
        waitUntil: "networkidle",
      });
      if (response?.status() !== 200)
        throw new Error(`${viewport.name} page returned ${response?.status()}`);
      const dimensions = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      if (dimensions.scrollWidth > dimensions.clientWidth)
        throw new Error(`${viewport.name} has horizontal overflow`);
      const options = page.getByLabel("選択肢").locator("label");
      const optionCount = await options.count();
      if (!optionCount) throw new Error(`${viewport.name} has no choices`);
      for (let index = 0; index < optionCount; index += 1) {
        const box = await options.nth(index).boundingBox();
        if (
          !box ||
          box.height < 56 ||
          box.x < 0 ||
          box.x + box.width > viewport.width
        )
          throw new Error(`${viewport.name} choice tap target is invalid`);
      }
      if (viewport.name === "mobile") {
        await options.first().click();
        const answerButton = page.getByRole("button", { name: "回答する" });
        const buttonBox = await answerButton.boundingBox();
        if (!buttonBox || buttonBox.height < 44)
          throw new Error("Mobile answer button is too small");
        await answerButton.click();
        await page
          .getByRole("heading", { name: /正解です|不正解です/ })
          .waitFor();
        await page.screenshot({
          path: "test-results/phase3-mobile.png",
          fullPage: true,
        });
      } else {
        await page.screenshot({
          path: "test-results/phase3-desktop.png",
          fullPage: true,
        });
      }
      console.log(
        `${viewport.name.toUpperCase()} width=${viewport.width} overflow=false choices=${optionCount}`,
      );
      const resultResponse = await page.goto(
        `http://localhost:3000/practice/result/${completedSession.id}`,
        { waitUntil: "networkidle" },
      );
      if (resultResponse?.status() !== 200)
        throw new Error(
          `${viewport.name} result returned ${resultResponse?.status()}`,
        );
      const resultOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      if (resultOverflow)
        throw new Error(`${viewport.name} result has horizontal overflow`);
      await page.screenshot({
        path: `test-results/phase3-result-${viewport.name}.png`,
        fullPage: true,
      });
      console.log(`${viewport.name.toUpperCase()}_RESULT overflow=false`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().finally(() => db.$disconnect());

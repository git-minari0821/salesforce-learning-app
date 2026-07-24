import "dotenv/config";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { db } from "../src/lib/db";

async function main() {
  const baseUrl = process.env.CAPTURE_BASE_URL ?? "http://localhost:3000";
  const url = new URL(baseUrl);
  const emails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  const session = await db.session.findFirst({
    where: {
      expires: { gt: new Date() },
      user: { email: { in: emails, mode: "insensitive" }, role: "ADMIN" },
    },
    orderBy: { expires: "desc" },
    select: { sessionToken: true },
  });
  if (!session) throw new Error("ACTIVE_ADMIN_SESSION_REQUIRED");
  await mkdir("test-results/phase29", { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addCookies([{
    name: url.protocol === "https:" ? "__Secure-authjs.session-token" : "authjs.session-token",
    value: session.sessionToken,
    domain: url.hostname,
    path: "/",
    httpOnly: true,
    sameSite: "Lax",
    secure: url.protocol === "https:",
  }]);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  for (const route of ["dashboard", "certifications", "mock-exams", "admin/question-feedback"]) {
    const response = await page.goto(`${baseUrl}/${route}`, { waitUntil: "networkidle" });
    if (response?.status() !== 200) throw new Error(`HTTP_${response?.status()}_${route}`);
    await page.screenshot({ path: `test-results/phase29/${route.replaceAll("/", "-")}-1280.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${baseUrl}/dashboard`, { waitUntil: "networkidle" });
  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  await page.screenshot({ path: "test-results/phase29/dashboard-375.png", fullPage: true });
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(`${baseUrl}/dashboard`, { waitUntil: "networkidle" });
  const hasOverflow768 = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  await page.screenshot({ path: "test-results/phase29/dashboard-768.png", fullPage: true });
  console.log(JSON.stringify({ consoleErrors: errors.length, horizontalOverflow375: hasOverflow, horizontalOverflow768: hasOverflow768 }));
  await browser.close();
}

main().finally(() => db.$disconnect());

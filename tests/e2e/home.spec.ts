import { expect, test } from "@playwright/test";

test("公開LPと料金・法務導線を表示する", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: "マーケティングナビゲーション" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Salesforce Learning Platform トップへ",
    }),
  ).toHaveAttribute("href", "/");
  await expect(
    page
      .getByLabel("マーケティングナビゲーション")
      .getByRole("link", { name: "無料で始める" }),
  ).toHaveAttribute("href", "/login");
  await expect(
    page.getByRole("link", { name: "料金", exact: true }),
  ).toHaveAttribute("href", "/pricing");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Salesforce資格学習",
  );
  await page.goto("/pricing");
  await expect(
    page.getByRole("heading", { name: "学習スタイルに合うプランを" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Free" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pro" })).toBeVisible();
  await page.getByRole("link", { name: "Proを始める" }).click();
  await expect(page).toHaveURL(/checkout\/mock/);
  await expect(page.getByText("Stripe決済は準備中です")).toBeVisible();
  for (const path of ["/terms", "/privacy", "/legal", "/contact"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
  }
});

test("資格カードは整列し、上部ナビに模試を重複表示しない", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/certifications");

  await expect(
    page.getByRole("navigation", { name: "公開ナビゲーション" }),
  ).not.toContainText("模試");

  const aligned = await page.evaluate(() => {
    const groups = Array.from(document.querySelectorAll("section")).map(
      (section) => Array.from(section.querySelectorAll("article")),
    );
    const cards = groups.find((items) => items.length >= 4)?.slice(0, 4) ?? [];
    const sectionNames = [
      "availability",
      "details",
      "progress",
      "official",
      "actions",
    ];
    return sectionNames.every((name) => {
      const positions = cards.map((card) =>
        Math.round(
          card
            .querySelector(`[data-card-section="${name}"]`)!
            .getBoundingClientRect().top,
        ),
      );
      return Math.max(...positions) - Math.min(...positions) <= 2;
    });
  });
  expect(aligned).toBe(true);
});

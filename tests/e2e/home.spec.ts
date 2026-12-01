import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }, testInfo) => {
  if (testInfo.title.includes("Cookie同意")) return;
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "salesforce-learning.analytics-consent",
      JSON.stringify({
        choice: "necessary",
        version: 1,
        acceptedAt: "2026-07-30T00:00:00.000Z",
      }),
    );
  });
});

test("Cookie同意を変更・保存・再表示できる", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() =>
    window.localStorage.removeItem("salesforce-learning.analytics-consent"),
  );
  await page.reload();
  await expect(
    page.getByRole("dialog", { name: "Cookieの利用について" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Analyticsを許可" }).click();
  await expect(
    page.getByRole("dialog", { name: "Cookieの利用について" }),
  ).toBeHidden();
  await page.reload();
  await expect(
    page.getByRole("dialog", { name: "Cookieの利用について" }),
  ).toBeHidden();
  await page.getByRole("button", { name: "Cookie設定" }).click();
  await page.getByRole("button", { name: "必須Cookieのみ" }).click();
  const consent = await page.evaluate(() =>
    JSON.parse(
      window.localStorage.getItem("salesforce-learning.analytics-consent") ??
        "{}",
    ),
  );
  expect(consent).toMatchObject({ choice: "necessary", version: 1 });
});

test("SEO公開ファイルとmetadataを提供する", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /^http:\/\/localhost:3000\/?$/,
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /opengraph-image/,
  );
  await expect(
    page.getByRole("heading", { name: "よくあるご質問" }),
  ).toBeVisible();
  expect((await page.request.get("/sitemap.xml")).status()).toBe(200);
  expect((await page.request.get("/robots.txt")).status()).toBe(200);
  expect((await page.request.get("/manifest.webmanifest")).status()).toBe(200);
  expect((await page.request.get("/opengraph-image")).status()).toBe(200);
});

test("未ログインで問い合わせを送信し受付番号を表示する", async ({ page }) => {
  const state = JSON.parse(process.env.PHASE10_E2E_STATE ?? "{}") as {
    contactEmail?: string;
  };
  await page.goto("/contact");
  await page.getByLabel("お名前").fill("Phase45 E2E");
  await page
    .getByLabel("メールアドレス")
    .fill(state.contactEmail ?? "phase45@example.invalid");
  await page.getByLabel("件名").fill("問い合わせE2E");
  await page.getByLabel("本文").fill("問い合わせフォームの動作確認です。");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "問い合わせを送信" }).click();
  await expect(
    page.getByRole("heading", { name: "お問い合わせを受け付けました" }),
  ).toBeVisible();
  await expect(page.getByText(/INQ-\d{8}-[A-F0-9]{8}/)).toBeVisible();
});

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
  await expect(
    page.getByRole("heading", { name: "正式提供前のお知らせ" }),
  ).toBeVisible();
  await expect(page.getByText("実際の請求は発生しません")).toBeVisible();
  await expect(page.getByText(/AI.*質問/)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Proプランは準備中" }),
  ).toBeDisabled();
  await expect(page.getByRole("link", { name: "Proを始める" })).toHaveCount(0);
  const checkoutResponse = await page.request.post("/api/stripe/checkout");
  expect(checkoutResponse.status()).toBe(401);
  const webhookResponse = await page.request.post("/api/stripe/webhook", {
    data: "{}",
  });
  expect([400, 503]).toContain(webhookResponse.status());
  for (const path of ["/terms", "/privacy", "/legal", "/contact"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
  }
});

test("資格カードはコンパクトでCTAと試験情報を表示する", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/certifications");

  await expect(
    page.getByRole("navigation", { name: "公開ナビゲーション" }),
  ).not.toContainText("模試");

  const cardLayout = await page.evaluate(() => {
    const groups = Array.from(document.querySelectorAll("section")).map(
      (section) => Array.from(section.querySelectorAll("article")),
    );
    const cards = groups.find((items) => items.length >= 4)?.slice(0, 4) ?? [];
    const heights = cards.map((card) =>
      Math.round(card.getBoundingClientRect().height),
    );
    const cardBottoms = cards.map((card) =>
      Math.round(card.getBoundingClientRect().bottom),
    );
    const actionBottoms = cards.map((card) =>
      Math.round(
        card
          .querySelector('[data-card-section="actions"]')!
          .getBoundingClientRect().bottom,
      ),
    );
    const sectionTops = (section: string) =>
      cards.map((card) =>
        Math.round(
          card
            .querySelector(`[data-card-section="${section}"]`)!
            .getBoundingClientRect().top,
        ),
      );
    const availabilityTops = sectionTops("availability");
    const progressTops = sectionTops("progress");
    return {
      maximumHeight: Math.max(...heights),
      cardBottomDifference: Math.max(...cardBottoms) - Math.min(...cardBottoms),
      actionBottomDifference:
        Math.max(...actionBottoms) - Math.min(...actionBottoms),
      largestBottomGap: Math.max(
        ...cardBottoms.map((bottom, index) => bottom - actionBottoms[index]),
      ),
      availabilityDifference:
        Math.max(...availabilityTops) - Math.min(...availabilityTops),
      progressDifference: Math.max(...progressTops) - Math.min(...progressTops),
    };
  });
  expect(cardLayout.maximumHeight).toBeLessThanOrEqual(720);
  expect(cardLayout.cardBottomDifference).toBeLessThanOrEqual(2);
  expect(cardLayout.actionBottomDifference).toBeLessThanOrEqual(2);
  expect(cardLayout.largestBottomGap).toBeLessThan(30);
  expect(cardLayout.availabilityDifference).toBeLessThanOrEqual(8);
  expect(cardLayout.progressDifference).toBeLessThanOrEqual(8);

  const examInfoButtons = page.getByRole("button", {
    name: "試験情報を見る",
  });
  const buttonCount = await examInfoButtons.count();
  expect(buttonCount).toBeGreaterThan(0);
  await examInfoButtons.first().click();
  await expect(
    page.getByRole("dialog").getByText("前提資格", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("dialog").getByText("試験問題数", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "試験情報を閉じる" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
});

for (const [width, maximumHeight] of [
  [375, 760],
  [768, 730],
] as const) {
  test(`資格カードは${width}px幅でも横にはみ出さない`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/certifications");
    const layout = await page.evaluate(() => {
      const card = document.querySelector("article");
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        height: card ? Math.round(card.getBoundingClientRect().height) : 0,
      };
    });
    expect(layout.overflow).toBe(false);
    expect(layout.height).toBeGreaterThan(0);
    expect(layout.height).toBeLessThanOrEqual(maximumHeight);
  });
}

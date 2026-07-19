import { expect, test } from "@playwright/test";

test("初期画面を表示する", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "学びを積み重ね",
  );
});

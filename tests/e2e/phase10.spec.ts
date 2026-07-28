import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

type State = {
  adminToken: string;
  userToken: string;
  editorToken: string;
  disabledToken: string;
  editorUserId: string;
  disabledUserId: string;
  certificationId: string;
  categoryId: string;
  certificationSlug: string;
  categorySlug: string;
  practiceSessionId: string;
  foreignSessionId: string;
  questionIds: string[];
  correctByQuestion: string[][];
  mockCertificationId: string;
  mockCertificationName: string;
};
const state = JSON.parse(process.env.PHASE10_E2E_STATE ?? "null") as State;
if (!state) throw new Error("PHASE10_E2E_STATE is required");

async function authenticate(page: Page, token: string) {
  await page.context().addCookies([
    {
      name: "authjs.session-token",
      value: token,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

test("ログイン済みLPと学習用ヘッダーを分離する", async ({ page }) => {
  await authenticate(page, state.userToken);
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("navigation", { name: "マーケティングナビゲーション" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "ダッシュボードへ" }).first(),
  ).toHaveAttribute("href", "/dashboard");
  await expect(page.getByRole("link", { name: "ログイン" })).toHaveCount(0);
  await expect(page.getByText("ログアウト")).toHaveCount(0);

  await page.goto("/dashboard", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("link", {
      name: "Salesforce Learning Platform トップへ",
    }),
  ).toHaveAttribute("href", "/");
  await expect(
    page.getByRole("link", { name: "ダッシュボード" }),
  ).toBeVisible();
});

test("USER演習・履歴・復習・所有者分離", async ({ page }) => {
  await authenticate(page, state.userToken);
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  for (const path of [
    "/certifications",
    "/dashboard",
    "/history",
    "/favorites",
    "/review",
    "/account",
  ]) {
    expect(
      (await page.goto(path, { waitUntil: "networkidle" }))?.status(),
    ).toBe(200);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
  }
  const first = await page.request.get(
    `/api/practice/sessions/${state.practiceSessionId}/questions/1`,
  );
  const q1 = await first.json();
  expect(first.status()).toBe(200);
  const wrong = q1.question.choices.find(
    (choice: { id: string }) => !state.correctByQuestion[0].includes(choice.id),
  );
  const a1 = await page.request.post(
    `/api/practice/sessions/${state.practiceSessionId}/answers`,
    {
      data: {
        practiceSessionQuestionId: q1.question.practiceSessionQuestionId,
        selectedChoiceIds: [wrong.id],
      },
    },
  );
  expect(a1.status()).toBe(201);
  expect((await a1.json()).isCorrect).toBe(false);
  const second = await page.request.get(
    `/api/practice/sessions/${state.practiceSessionId}/questions/2`,
  );
  const q2 = await second.json();
  expect(
    (
      await page.request.post(
        `/api/practice/sessions/${state.practiceSessionId}/answers`,
        {
          data: {
            practiceSessionQuestionId: q2.question.practiceSessionQuestionId,
            selectedChoiceIds: state.correctByQuestion[1],
          },
        },
      )
    ).status(),
  ).toBe(201);
  expect(
    (
      await page.goto(`/practice/result/${state.practiceSessionId}`, {
        waitUntil: "networkidle",
      })
    )?.status(),
  ).toBe(200);
  await page.goto("/history", { waitUntil: "networkidle" });
  await expect(page.getByText(/Phase10/).first()).toBeVisible();
  expect(
    (
      await page.request.put(`/api/questions/${state.questionIds[0]}/favorite`)
    ).status(),
  ).toBe(200);
  expect(
    (
      await page.request.delete(
        `/api/questions/${state.questionIds[0]}/favorite`,
      )
    ).status(),
  ).toBe(200);
  await page.goto("/review", { waitUntil: "networkidle" });
  await expect(page.getByText(/Phase10/).first()).toBeVisible();
  expect(
    (
      await page.request.get(
        `/api/practice/sessions/${state.foreignSessionId}/questions/1`,
      )
    ).status(),
  ).toBe(404);
  await page.goto("/admin", { waitUntil: "networkidle" });
  await page.waitForURL("**/forbidden");
  expect(page.url()).toContain("/forbidden");
  expect(
    (
      await page.request.put("/api/admin/questions/phase23/review", {
        data: {
          questionId: "forbidden",
          version: 1,
          decision: "ON_HOLD",
          note: "",
        },
      })
    ).status(),
  ).toBe(403);
  expect(
    (await page.request.post("/api/admin/questions", { data: {} })).status(),
  ).toBe(403);
  expect(errors).toEqual([]);
});

test("Phase22.5 Administrator模試設定と20問演習を利用できる", async ({
  page,
}) => {
  await authenticate(page, state.adminToken);
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  expect(
    (
      await page.goto("/admin/certifications", {
        waitUntil: "networkidle",
      })
    )?.status(),
  ).toBe(200);
  const administratorOption = page
    .getByLabel("編集対象")
    .locator("option", { hasText: "Salesforce Certified Administrator" });
  const administratorId = await administratorOption.getAttribute("value");
  expect(administratorId).toBeTruthy();
  await page.getByLabel("編集対象").selectOption(administratorId!);
  await expect(page.getByLabel("問題数")).toHaveValue("60");
  await expect(page.getByLabel("制限時間（分）")).toHaveValue("105");
  await expect(page.getByLabel("合格基準（%）")).toHaveValue("65");

  const practice = await page.request.post("/api/practice/sessions", {
    data: {
      certificationId: administratorId,
      categoryIds: [],
      target: "ALL",
      order: "SEQUENTIAL",
      count: 20,
    },
  });
  expect(practice.status()).toBe(201);
  const body = await practice.json();
  expect(body.questionCount).toBe(20);
  expect(body.firstQuestionUrl).toContain("/practice/session/");
  expect(errors).toEqual([]);
});

test("Phase12模試の開始・途中保存・提出・結果", async ({ page }) => {
  await authenticate(page, state.userToken);
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const catalog = await page.goto("/mock-exams", { waitUntil: "networkidle" });
  expect(catalog?.status()).toBe(200);
  await expect(page.getByText(state.mockCertificationName)).toBeVisible();
  await page.goto("/certifications", { waitUntil: "networkidle" });
  await expect(
    page.getByText("Salesforce 認定 Platform App Builder"),
  ).toBeVisible();
  await expect(
    page.getByText("Salesforce 認定 Platform Developer I", { exact: true }),
  ).toBeVisible();

  const started = await page.request.post("/api/mock-exams", {
    data: { certificationId: state.mockCertificationId },
  });
  expect(started.status()).toBe(201);
  const created = await started.json();
  const stateResponse = await page.request.get(`/api/mock-exams/${created.id}`);
  expect(stateResponse.status()).toBe(200);
  const bodyText = await stateResponse.text();
  expect(bodyText).not.toContain('"isCorrect"');
  expect(bodyText).not.toContain('"explanation"');
  const exam = JSON.parse(bodyText);
  expect(
    new Set(
      exam.questions.map(
        (item: { question: { id: string } }) => item.question.id,
      ),
    ).size,
  ).toBe(2);

  const first = exam.questions[0];
  const firstChoice = first.question.choices[0].id;
  const saved = await page.request.put(
    `/api/mock-exams/${created.id}/answers`,
    {
      data: {
        sessionQuestionId: first.sessionQuestionId,
        selectedChoiceIds: [firstChoice],
        isMarked: true,
        version: exam.version,
      },
    },
  );
  expect(saved.status()).toBe(200);
  const savedBody = await saved.json();
  const changed = await page.request.put(
    `/api/mock-exams/${created.id}/answers`,
    {
      data: {
        sessionQuestionId: first.sessionQuestionId,
        selectedChoiceIds: [firstChoice],
        isMarked: false,
        version: savedBody.version,
      },
    },
  );
  expect(changed.status()).toBe(200);

  for (const viewport of [
    { width: 375, height: 812 },
    { width: 768, height: 900 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    expect(
      (
        await page.goto(`/mock-exams/${created.id}`, {
          waitUntil: "networkidle",
        })
      )?.status(),
    ).toBe(200);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
    await expect(page.getByLabel(/残り時間/)).toBeVisible();
    for (const button of await page.locator("main button:visible").all()) {
      const box = await button.boundingBox();
      if (box) expect(box.height).toBeGreaterThanOrEqual(44);
    }
  }

  const submitted = await page.request.post(
    `/api/mock-exams/${created.id}/submit`,
    {
      data: { version: (await changed.json()).version },
    },
  );
  expect(submitted.status()).toBe(200);
  expect((await submitted.json()).unansweredCount).toBe(1);
  expect(
    (
      await page.request.post(`/api/mock-exams/${created.id}/submit`, {
        data: { version: 999 },
      })
    ).status(),
  ).toBe(409);
  const result = await page.request.get(`/api/mock-exams/${created.id}/result`);
  expect(result.status()).toBe(200);
  const resultBody = await result.json();
  expect(resultBody.questions).toHaveLength(2);
  expect(
    resultBody.questions[0].question.choices.some(
      (choice: { isCorrect: boolean }) => choice.isCorrect,
    ),
  ).toBe(true);
  expect(resultBody.status).toBe("SUBMITTED");

  expect(
    (
      await page.goto(`/mock-exams/${created.id}/result`, {
        waitUntil: "networkidle",
      })
    )?.status(),
  ).toBe(200);
  expect(errors).toEqual([]);
});

test("Phase12模試は他ユーザーから取得できない", async ({ page }) => {
  await authenticate(page, state.userToken);
  const started = await page.request.post("/api/mock-exams", {
    data: { certificationId: state.mockCertificationId },
  });
  const created = await started.json();
  await page.context().clearCookies();
  await authenticate(page, state.adminToken);
  expect(
    (await page.request.get(`/api/mock-exams/${created.id}`)).status(),
  ).toBe(404);
});

test("ADMIN問題管理・CSV・AI画面", async ({ page }) => {
  await authenticate(page, state.adminToken);
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  expect(
    (await page.goto("/admin", { waitUntil: "networkidle" }))?.status(),
  ).toBe(200);
  const base = {
    certificationId: state.certificationId,
    categoryId: state.categoryId,
    questionText: `Phase10 admin ${randomUUID()}`,
    questionType: "SINGLE",
    correctChoiceCount: 1,
    difficulty: "MEDIUM",
    explanation: "正式解説",
    sourceUrl: "",
    sourceNote: "Phase10 E2E",
    verifiedAt: new Date().toISOString(),
    status: "DRAFT",
    tags: ["phase10"],
    choices: [
      {
        choiceText: "正解",
        isCorrect: true,
        explanation: "正しい",
        sortOrder: 1,
      },
      {
        choiceText: "誤答",
        isCorrect: false,
        explanation: "誤り",
        sortOrder: 2,
      },
    ],
  };
  const created = await page.request.post("/api/admin/questions", {
    data: base,
  });
  const item = await created.json();
  expect(created.status()).toBe(201);
  expect(
    (
      await page.request.put(`/api/admin/questions/${item.id}`, {
        data: { ...base, status: "PUBLISHED", version: item.version },
      })
    ).status(),
  ).toBe(200);
  expect(
    (await page.request.delete(`/api/admin/questions/${item.id}`)).status(),
  ).toBe(200);
  const template = await page.request.get("/api/admin/csv/template");
  expect(template.status()).toBe(200);
  expect((await template.body())[0]).toBe(0xef);
  const text = `Phase10 CSV ${randomUUID()}`;
  const csv = `certification_slug,category_slug,question_text,question_type,correct_choice_count,difficulty,explanation,status,source_note,choice_1_text,choice_1_correct,choice_1_explanation,choice_2_text,choice_2_correct,choice_2_explanation\n${state.certificationSlug},${state.categorySlug},${text},SINGLE,1,EASY,正式解説,DRAFT,Phase10 E2E,正解,true,正しい,誤答,false,誤り`;
  const file = {
    name: "phase10.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  };
  expect(
    (
      await page.request.post("/api/admin/csv/preview", { multipart: { file } })
    ).status(),
  ).toBe(200);
  expect(
    (
      await page.request.post("/api/admin/csv/import", {
        multipart: { mode: "ATOMIC", file },
      })
    ).status(),
  ).toBe(200);
  for (const path of [
    "/admin/questions",
    "/admin/questions/ai-generate",
    "/admin/questions/csv",
    "/admin/questions/phase20",
    "/admin/questions/phase23",
    "/admin/subscriptions",
  ])
    expect(
      (await page.goto(path, { waitUntil: "networkidle" }))?.status(),
    ).toBe(200);
  expect(errors).toEqual([]);
});

test("375・768・1280pxとフォーム基本アクセシビリティ", async ({ page }) => {
  await authenticate(page, state.adminToken);
  for (const viewport of [
    { width: 375, height: 812 },
    { width: 768, height: 900 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/admin/questions/new", { waitUntil: "networkidle" });
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
    for (const button of await page.locator("main button:visible").all()) {
      const box = await button.boundingBox();
      if (box) expect(box.height).toBeGreaterThanOrEqual(44);
    }
    expect(await page.locator("main label").count()).toBeGreaterThan(0);
    await page.goto("/admin/questions/phase23", {
      waitUntil: "networkidle",
    });
    await expect(page.getByText("Phase23 公開前レビュー")).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
  }
});

test("Phase11のUSER・EDITOR・無効ユーザー権限", async ({ page }) => {
  await authenticate(page, state.editorToken);
  expect(
    (await page.goto("/admin", { waitUntil: "networkidle" }))?.status(),
  ).toBe(200);
  await expect(
    page.getByRole("link", { name: /AIで問題案を生成/ }),
  ).toHaveCount(0);
  await expect(page.getByRole("link", { name: /ユーザー管理/ })).toHaveCount(0);
  await page.goto("/admin/users", { waitUntil: "networkidle" });
  await page.waitForURL("**/forbidden");
  await page.goto("/admin/questions/phase23", { waitUntil: "networkidle" });
  await page.waitForURL("**/forbidden");
  expect(
    (
      await page.request.post("/api/admin/questions/phase23/review", {
        data: { items: [{ questionId: "forbidden", version: 1 }] },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await page.request.put("/api/admin/users", {
        data: {
          userId: state.disabledUserId,
          role: "USER",
          isActive: true,
          version: 1,
        },
      })
    ).status(),
  ).toBe(403);

  const base = {
    certificationId: state.certificationId,
    categoryId: state.categoryId,
    questionText: `Phase11 editor ${randomUUID()}`,
    questionType: "SINGLE",
    correctChoiceCount: 1,
    difficulty: "MEDIUM",
    explanation: "Phase11 explanation",
    sourceUrl: "",
    sourceNote: "Phase10 E2E",
    verifiedAt: "",
    status: "DRAFT",
    tags: ["phase11"],
    choices: [
      {
        choiceText: "correct",
        isCorrect: true,
        explanation: "correct",
        sortOrder: 1,
      },
      {
        choiceText: "incorrect",
        isCorrect: false,
        explanation: "incorrect",
        sortOrder: 2,
      },
    ],
  };
  const created = await page.request.post("/api/admin/questions", {
    data: base,
  });
  expect(created.status()).toBe(201);
  const item = await created.json();
  expect(
    (
      await page.request.put(`/api/admin/questions/${item.id}`, {
        data: { ...base, status: "PUBLISHED", version: item.version },
      })
    ).status(),
  ).toBe(403);
  expect(
    (await page.request.delete(`/api/admin/questions/${item.id}`)).status(),
  ).toBe(403);

  await page.context().clearCookies();
  await authenticate(page, state.disabledToken);
  await page.goto("/dashboard", { waitUntil: "networkidle" });
  await page.waitForURL("**/login?error=AccountDisabled");
  expect((await page.request.get("/api/dashboard")).status()).toBe(401);
});

test("Phase11ユーザー管理とレスポンシブ表示", async ({ page }) => {
  await authenticate(page, state.adminToken);
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  expect(
    (
      await page.request.put("/api/admin/users", {
        data: {
          userId: state.disabledUserId,
          role: "USER",
          isActive: true,
          version: 1,
          note: "Phase11 E2E",
        },
      })
    ).status(),
  ).toBe(200);
  for (const viewport of [
    { width: 375, height: 812 },
    { width: 768, height: 900 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    expect(
      (await page.goto("/admin/users", { waitUntil: "networkidle" }))?.status(),
    ).toBe(200);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);
  }
  expect(errors).toEqual([]);
});

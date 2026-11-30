import { describe, expect, it } from "vitest";
import { buildCertificationActions } from "./certification-actions";

describe("buildCertificationActions", () => {
  const base = {
    certificationId: "cert-1",
    mockExamEnabled: true,
    hasQuestions: true,
  };

  it("offers the four learning modes on the detail page", () => {
    const actions = buildCertificationActions({
      ...base,
      isAuthenticated: true,
    });
    expect(actions.map(({ label }) => label)).toEqual([
      "演習",
      "復習",
      "不正解",
      "模試",
    ]);
    expect(actions.map(({ href }) => href)).toEqual([
      "/practice/setup?certificationId=cert-1&target=ALL",
      "/review?certificationId=cert-1",
      "/practice/setup?certificationId=cert-1&target=INCORRECT",
      "/mock-exams?certificationId=cert-1",
    ]);
    expect(actions.every(({ disabled }) => !disabled)).toBe(true);
  });

  it("sends guests to login and back to the same destination", () => {
    const [practice] = buildCertificationActions({
      ...base,
      isAuthenticated: false,
    });
    expect(practice.href).toBe(
      `/login?callbackUrl=${encodeURIComponent("/practice/setup?certificationId=cert-1&target=ALL")}`,
    );
  });

  it("disables the mock exam when it is not enabled", () => {
    const actions = buildCertificationActions({
      ...base,
      isAuthenticated: true,
      mockExamEnabled: false,
    });
    expect(actions.find(({ key }) => key === "mock")?.disabled).toBe(true);
    expect(actions.find(({ key }) => key === "practice")?.disabled).toBe(false);
  });

  it("disables every mode when there are no published questions", () => {
    const actions = buildCertificationActions({
      ...base,
      isAuthenticated: true,
      hasQuestions: false,
    });
    expect(actions.every(({ disabled }) => disabled)).toBe(true);
  });
});

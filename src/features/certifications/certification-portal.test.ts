import { describe, expect, it } from "vitest";
import {
  CERTIFICATION_EXAM_INFO_ACTION,
  CERTIFICATION_LEARNING_ACTIONS,
} from "./certification-portal";

describe("certification portal actions", () => {
  it("shows the four primary learning actions", () => {
    expect(CERTIFICATION_LEARNING_ACTIONS).toEqual([
      "演習",
      "復習",
      "不正解",
      "模試",
    ]);
  });

  it("does not promote unanswered or ambiguous weakness actions", () => {
    expect(CERTIFICATION_LEARNING_ACTIONS).not.toContain("未回答");
    expect(CERTIFICATION_LEARNING_ACTIONS).not.toContain("弱点");
  });

  it("keeps detailed exam information available outside the compact card", () => {
    expect(CERTIFICATION_EXAM_INFO_ACTION).toBe("試験情報を見る");
  });
});

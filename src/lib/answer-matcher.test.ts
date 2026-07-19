import { describe, expect, it } from "vitest";
import { isExactMatch } from "@/lib/answer-matcher";

describe("isExactMatch", () => {
  it("accepts a single exact answer", () =>
    expect(isExactMatch(["a"], ["a"])).toBe(true));
  it("rejects a wrong single answer", () =>
    expect(isExactMatch(["b"], ["a"])).toBe(false));
  it("accepts a multiple answer regardless of order", () =>
    expect(isExactMatch(["b", "a"], ["a", "b"])).toBe(true));
  it("does not award partial credit", () =>
    expect(isExactMatch(["a"], ["a", "b"])).toBe(false));
  it("rejects duplicate selections", () =>
    expect(isExactMatch(["a", "a"], ["a"])).toBe(false));
});

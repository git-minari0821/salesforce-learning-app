import { describe, expect, it } from "vitest";
import { applyChoiceOrder, createChoiceOrder } from "@/lib/choice-order";

describe("choice order", () => {
  const choices = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];

  it("creates a complete shuffled ID order without mutating choices", () => {
    expect(createChoiceOrder(choices, () => 0)).toEqual(["b", "c", "d", "a"]);
    expect(choices.map(({ id }) => id)).toEqual(["a", "b", "c", "d"]);
  });

  it("replays the persisted order and appends newly discovered choices", () => {
    expect(applyChoiceOrder(choices, ["c", "a", "d"])).toEqual([
      { id: "c" },
      { id: "a" },
      { id: "d" },
      { id: "b" },
    ]);
  });

  it("keeps legacy database order when no persisted order exists", () => {
    expect(applyChoiceOrder(choices, [])).toEqual(choices);
  });
});

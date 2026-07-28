import { describe, expect, it } from "vitest";
import { USER_NAV_LINKS } from "./user-nav";

describe("USER_NAV_LINKS", () => {
  it("keeps learning navigation without the duplicated mock-exam tab", () => {
    expect(USER_NAV_LINKS).not.toContainEqual(["/mock-exams", "模試"]);
    expect(USER_NAV_LINKS).toContainEqual(["/certifications", "資格"]);
    expect(USER_NAV_LINKS).toContainEqual(["/review", "復習"]);
  });
});

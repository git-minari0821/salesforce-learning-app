import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SafeMarkdown } from "@/components/ui/safe-markdown";

describe("SafeMarkdown", () => {
  it("renders markdown while escaping raw HTML", () => {
    const { container } = render(
      <SafeMarkdown>
        {"## 結論\n**重要** <script>alert(1)</script>"}
      </SafeMarkdown>,
    );
    expect(screen.getByText("結論")).toBeInTheDocument();
    expect(screen.getByText("重要")).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).toContain("<script>");
  });
  it("rejects unsafe link protocols", () => {
    const { container } = render(
      <SafeMarkdown>{"[危険](javascript:alert(1))"}</SafeMarkdown>,
    );
    expect(container.querySelector("a")).toBeNull();
  });
});

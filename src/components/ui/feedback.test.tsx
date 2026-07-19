import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { StatusMessage } from "@/components/ui/status-message";

describe("quality feedback UI", () => {
  it("provides an accessible loading label", () => {
    render(<PageSkeleton />);
    expect(screen.getByText("読み込み中です")).toBeInTheDocument();
  });

  it("renders a reusable empty state", () => {
    render(
      <EmptyState title="データがありません" description="登録してください" />,
    );
    expect(
      screen.getByRole("heading", { name: "データがありません" }),
    ).toBeInTheDocument();
  });

  it("uses alert semantics for failures and status semantics for success", () => {
    const { rerender } = render(
      <StatusMessage type="error">失敗</StatusMessage>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("失敗");
    rerender(<StatusMessage type="success">成功</StatusMessage>);
    expect(screen.getByRole("status")).toHaveTextContent("成功");
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlanCard } from "@/components/marketing/plan-card";

describe("PlanCard", () => {
  it("renders the Free call to action as a readable outline button", () => {
    render(<PlanCard name="Free" price="¥0" features={["演習"]} />);
    const link = screen.getByRole("link", { name: "無料で始める" });
    expect(link).toHaveAttribute("href", "/login");
    // default variant の白文字・塗りが混ざると白地に白文字になる。
    expect(link.className).not.toContain("text-primary-foreground");
    expect(link.className).not.toContain("bg-primary");
    expect(link.className).toContain("bg-background");
  });

  it("shows the Pro call to action as unavailable during the beta", () => {
    render(
      <PlanCard name="Pro" price="¥980" features={["全資格"]} recommended />,
    );
    expect(screen.queryByRole("link", { name: "Proを始める" })).toBeNull();
    const label = screen.getByText("Proプランは準備中");
    expect(label).toHaveAttribute("aria-disabled", "true");
  });
});

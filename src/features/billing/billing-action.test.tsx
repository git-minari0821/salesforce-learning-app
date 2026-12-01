import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BillingAction } from "@/features/billing/billing-action";

describe("BillingAction during the beta", () => {
  afterEach(() => cleanup());
  it.each(["LOGIN", "CHECKOUT"] as const)(
    "disables the %s purchase button and shows the notice",
    (action) => {
      render(<BillingAction action={action} configured />);
      const button = screen.getByRole("button", { name: "Proプランは準備中" });
      expect(button).toBeDisabled();
      expect(screen.queryByText("Proを始める")).toBeNull();
      expect(
        screen.getByText(/現在はProプランのお申し込みを受け付けていません/),
      ).toBeInTheDocument();
    },
  );

  it("keeps the portal button for existing subscriptions", () => {
    render(<BillingAction action="PORTAL" configured />);
    expect(screen.getByRole("button", { name: "契約を管理" })).toBeEnabled();
  });
});

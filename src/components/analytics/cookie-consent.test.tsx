import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CookieConsent } from "./cookie-consent";
import {
  ANALYTICS_CONSENT_STORAGE_KEY,
  ANALYTICS_CONSENT_VERSION,
} from "@/lib/analytics";

describe("CookieConsent", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows on the first visit and stores necessary-only consent", async () => {
    render(<CookieConsent />);
    const button = await screen.findByRole("button", {
      name: "必須Cookieのみ",
    });
    fireEvent.click(button);
    expect(
      JSON.parse(
        window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY) ?? "{}",
      ),
    ).toMatchObject({
      choice: "necessary",
      version: ANALYTICS_CONSENT_VERSION,
    });
  });

  it("stores analytics consent", async () => {
    render(<CookieConsent />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Analyticsを許可" }),
    );
    expect(
      JSON.parse(
        window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY) ?? "{}",
      ).choice,
    ).toBe("analytics");
  });
});

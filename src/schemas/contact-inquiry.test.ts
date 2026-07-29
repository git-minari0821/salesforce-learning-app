import { describe, expect, it } from "vitest";
import { contactInquirySchema, maskEmail } from "@/schemas/contact-inquiry";

const valid = {
  name: "テスト利用者",
  email: "user@example.com",
  category: "BUG",
  subject: "表示について",
  body: "確認をお願いします。",
  agreed: true,
  website: "",
} as const;

describe("contactInquirySchema", () => {
  it("accepts a valid inquiry and normalizes email", () => {
    expect(
      contactInquirySchema.parse({ ...valid, email: "USER@EXAMPLE.COM" }).email,
    ).toBe("user@example.com");
  });
  it("rejects invalid email, oversized text, and honeypot", () => {
    expect(
      contactInquirySchema.safeParse({ ...valid, email: "invalid" }).success,
    ).toBe(false);
    expect(
      contactInquirySchema.safeParse({ ...valid, body: "a".repeat(5001) })
        .success,
    ).toBe(false);
    expect(
      contactInquirySchema.safeParse({ ...valid, website: "bot" }).success,
    ).toBe(false);
  });
  it("removes HTML and masks list email", () => {
    expect(
      contactInquirySchema.parse({ ...valid, body: "<b>Hello</b>" }).body,
    ).toBe("Hello");
    expect(maskEmail("person@example.com")).toBe("p***@example.com");
  });
});

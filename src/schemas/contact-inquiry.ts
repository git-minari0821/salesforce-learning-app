import { z } from "zod";

const plainText = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .transform((value) =>
      value
        .replace(/<[^>]*>/g, "")
        .replace(/[<>]/g, "")
        .replace(/\p{C}/gu, " ")
        .replace(/\s+/g, " ")
        .trim(),
    );

export const contactInquirySchema = z.object({
  name: plainText(100),
  email: z
    .email()
    .max(254)
    .transform((value) => value.trim().toLowerCase()),
  category: z.enum([
    "SERVICE_USAGE",
    "CONTENT_FEEDBACK",
    "BILLING",
    "BUG",
    "CORPORATE_TRAINING",
    "OTHER",
  ]),
  subject: plainText(200),
  body: plainText(5000),
  agreed: z.literal(true),
  website: z.string().max(0),
});

export const inquiryMessageSchema = z.object({
  inquiryId: z.string().cuid(),
  body: plainText(5000),
});

export const inquiryAdminUpdateSchema = z.object({
  inquiryId: z.string().cuid(),
  status: z.enum([
    "NEW",
    "IN_PROGRESS",
    "WAITING_FOR_USER",
    "RESOLVED",
    "CLOSED",
    "SPAM",
  ]),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]),
  assignedAdminId: z.string().cuid().nullable(),
  note: z.string().trim().max(2000).optional().default(""),
});

export const betaApplicationSchema = z.object({
  purpose: plainText(1000),
  plannedCertification: plainText(200),
  canProvideFeedback: z.boolean(),
});

export function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  return `${local.slice(0, 1)}***@${domain}`;
}

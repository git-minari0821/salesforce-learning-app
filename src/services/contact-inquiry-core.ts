import { randomBytes } from "node:crypto";
import type { ContactInquiryStatus } from "@/generated/prisma/enums";

const transitions: Record<ContactInquiryStatus, ContactInquiryStatus[]> = {
  NEW: ["IN_PROGRESS", "SPAM", "CLOSED"],
  IN_PROGRESS: ["WAITING_FOR_USER", "RESOLVED", "SPAM", "CLOSED"],
  WAITING_FOR_USER: ["IN_PROGRESS", "RESOLVED", "CLOSED"],
  RESOLVED: ["IN_PROGRESS", "CLOSED"],
  CLOSED: ["IN_PROGRESS"],
  SPAM: ["NEW"],
};

export function canTransitionInquiry(
  from: ContactInquiryStatus,
  to: ContactInquiryStatus,
) {
  return from === to || transitions[from].includes(to);
}

export function createReferenceNumber(
  now = new Date(),
  random = randomBytes(4).toString("hex"),
) {
  return `INQ-${now.toISOString().slice(0, 10).replaceAll("-", "")}-${random.toUpperCase()}`;
}

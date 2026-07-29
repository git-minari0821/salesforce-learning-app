import { db } from "@/lib/db";
import type { ContactInquiryStatus } from "@/generated/prisma/enums";
import type { z } from "zod";
import type {
  betaApplicationSchema,
  contactInquirySchema,
  inquiryAdminUpdateSchema,
} from "@/schemas/contact-inquiry";
import {
  canTransitionInquiry,
  createReferenceNumber,
} from "@/services/contact-inquiry-core";

export class ContactInquiryError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}

export async function createContactInquiry(
  user: { id: string; name: string | null; email: string | null } | null,
  input: z.infer<typeof contactInquirySchema>,
) {
  const referenceNumber = createReferenceNumber();
  return db.contactInquiry.create({
    data: {
      referenceNumber,
      userId: user?.id,
      name: user?.name?.trim() || input.name,
      email: user?.email?.toLowerCase() || input.email,
      category: input.category,
      subject: input.subject,
      body: input.body,
      auditLogs: { create: { action: "INQUIRY_CREATED" } },
    },
    select: { referenceNumber: true, createdAt: true },
  });
}

export function listOwnInquiries(userId: string) {
  return db.contactInquiry.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      referenceNumber: true,
      category: true,
      subject: true,
      status: true,
      updatedAt: true,
    },
  });
}

export async function getOwnInquiry(userId: string, id: string) {
  const inquiry = await db.contactInquiry.findFirst({
    where: { id, userId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!inquiry) throw new ContactInquiryError("NOT_FOUND");
  return inquiry;
}

export async function addUserMessage(
  userId: string,
  inquiryId: string,
  body: string,
) {
  const inquiry = await db.contactInquiry.findFirst({
    where: { id: inquiryId, userId },
  });
  if (!inquiry) throw new ContactInquiryError("NOT_FOUND");
  if (["CLOSED", "SPAM"].includes(inquiry.status))
    throw new ContactInquiryError("MESSAGE_NOT_ALLOWED");
  return db.$transaction([
    db.contactInquiryMessage.create({
      data: { inquiryId, senderType: "USER", senderUserId: userId, body },
    }),
    db.contactInquiry.update({
      where: { id: inquiryId },
      data: {
        status:
          inquiry.status === "WAITING_FOR_USER"
            ? "IN_PROGRESS"
            : inquiry.status,
      },
    }),
    db.contactInquiryAuditLog.create({
      data: { inquiryId, actorUserId: userId, action: "USER_MESSAGE_ADDED" },
    }),
  ]);
}

export function listAdminInquiries(filters: {
  status?: ContactInquiryStatus;
  category?: string;
  q?: string;
}) {
  return db.contactInquiry.findMany({
    where: {
      status: filters.status,
      category: filters.category as never,
      OR: filters.q
        ? [
            { referenceNumber: { contains: filters.q } },
            { subject: { contains: filters.q, mode: "insensitive" } },
          ]
        : undefined,
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { assignedAdmin: { select: { name: true } } },
  });
}

export async function updateInquiryByAdmin(
  actorId: string,
  input: z.infer<typeof inquiryAdminUpdateSchema>,
) {
  return db.$transaction(async (tx) => {
    const current = await tx.contactInquiry.findUnique({
      where: { id: input.inquiryId },
    });
    if (!current) throw new ContactInquiryError("NOT_FOUND");
    if (!canTransitionInquiry(current.status, input.status))
      throw new ContactInquiryError("INVALID_STATUS_TRANSITION");
    const updated = await tx.contactInquiry.update({
      where: { id: current.id },
      data: {
        status: input.status,
        priority: input.priority,
        assignedAdminId: input.assignedAdminId,
        resolvedAt:
          input.status === "RESOLVED" ? new Date() : current.resolvedAt,
      },
    });
    if (input.note) {
      await tx.contactInquiryMessage.create({
        data: {
          inquiryId: current.id,
          senderType: "ADMIN",
          senderUserId: actorId,
          body: input.note,
        },
      });
    }
    await tx.contactInquiryAuditLog.create({
      data: {
        inquiryId: current.id,
        actorUserId: actorId,
        action: "ADMIN_UPDATED",
        metadata: { previousStatus: current.status, newStatus: input.status },
      },
    });
    return updated;
  });
}

export function saveBetaApplication(
  userId: string,
  input: z.infer<typeof betaApplicationSchema>,
) {
  return db.betaApplication.upsert({
    where: { userId },
    create: { userId, ...input },
    update: input,
  });
}

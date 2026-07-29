"use server";

import { revalidatePath } from "next/cache";
import { requireActiveUser } from "@/lib/permissions";
import { inquiryMessageSchema } from "@/schemas/contact-inquiry";
import { addUserMessage } from "@/services/contact-inquiry-service";

export async function addInquiryMessageAction(formData: FormData) {
  const user = await requireActiveUser();
  const parsed = inquiryMessageSchema.safeParse({
    inquiryId: formData.get("inquiryId"),
    body: formData.get("body"),
  });
  if (!parsed.success) return;
  await addUserMessage(user.id, parsed.data.inquiryId, parsed.data.body);
  revalidatePath(`/account/inquiries/${parsed.data.inquiryId}`);
}

"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/permissions";
import { inquiryAdminUpdateSchema } from "@/schemas/contact-inquiry";
import { updateInquiryByAdmin } from "@/services/contact-inquiry-service";

export async function updateInquiryAction(formData: FormData) {
  const actor = await requireAdmin();
  const parsed = inquiryAdminUpdateSchema.safeParse({
    inquiryId: formData.get("inquiryId"),
    status: formData.get("status"),
    priority: formData.get("priority"),
    assignedAdminId: formData.get("assignedAdminId") || null,
    note: formData.get("note"),
  });
  if (!parsed.success) return;
  await updateInquiryByAdmin(actor.id, parsed.data);
  revalidatePath("/admin/inquiries");
  revalidatePath(`/admin/inquiries/${parsed.data.inquiryId}`);
}

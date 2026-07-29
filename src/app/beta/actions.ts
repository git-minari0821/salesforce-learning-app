"use server";

import { redirect } from "next/navigation";
import { requireActiveUser } from "@/lib/permissions";
import { betaApplicationSchema } from "@/schemas/contact-inquiry";
import { saveBetaApplication } from "@/services/contact-inquiry-service";

export async function applyBetaAction(formData: FormData) {
  const user = await requireActiveUser();
  const parsed = betaApplicationSchema.safeParse({
    purpose: formData.get("purpose"),
    plannedCertification: formData.get("plannedCertification"),
    canProvideFeedback: formData.get("canProvideFeedback") === "on",
  });
  if (!parsed.success) return;
  await saveBetaApplication(user.id, parsed.data);
  redirect("/beta?applied=1");
}

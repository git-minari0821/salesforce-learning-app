"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  categoryInputSchema,
  certificationInputSchema,
  questionInputSchema,
} from "@/schemas/admin";
import { requireAdmin, requireEditorOrAdmin } from "@/lib/permissions";
import {
  archiveAdminQuestion,
  createAdminQuestion,
  deleteCategory,
  deleteCertification,
  saveCategory,
  saveCertification,
  updateAdminQuestion,
} from "@/services/admin-service";
import {
  phase22PublishSchema,
  phase22ReviewDecisionSchema,
} from "@/schemas/phase22-review";
import {
  publishPhase22Questions,
  setPhase22ReviewDecision,
} from "@/services/phase22-review-service";

export type AdminActionState = {
  error?: string;
  success?: string;
  noticeId?: string;
};
const value = (form: FormData, key: string) => String(form.get(key) ?? "");
const adminActor = async () => {
  const user = await requireAdmin();
  return user;
};
const editorActor = async () => {
  const user = await requireEditorOrAdmin();
  return user;
};

export async function saveCertificationAction(
  _state: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  const parsed = certificationInputSchema.safeParse({
    slug: value(form, "slug"),
    name: value(form, "name"),
    description: value(form, "description"),
    isPublished: form.get("isPublished") === "on",
    sortOrder: Number(value(form, "sortOrder")),
    examDurationMinutes: value(form, "examDurationMinutes"),
    examQuestionCount: value(form, "examQuestionCount"),
    passingScorePercent: value(form, "passingScorePercent"),
    officialUrl: value(form, "officialUrl"),
    outlineVerifiedAt: value(form, "outlineVerifiedAt"),
    mockExamEnabled: form.get("mockExamEnabled") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await saveCertification(
      await adminActor(),
      parsed.data,
      value(form, "id") || undefined,
    );
    revalidatePath("/admin/certifications");
    return { success: "資格を保存しました", noticeId: randomUUID() };
  } catch {
    return {
      error: "保存できませんでした。slugの重複やIDを確認してください。",
    };
  }
}
export async function deleteCertificationAction(form: FormData) {
  await deleteCertification(await adminActor(), value(form, "id"));
  revalidatePath("/admin/certifications");
}

export async function saveCategoryAction(
  _state: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  const parsed = categoryInputSchema.safeParse({
    certificationId: value(form, "certificationId"),
    slug: value(form, "slug"),
    name: value(form, "name"),
    description: value(form, "description"),
    isPublished: form.get("isPublished") === "on",
    sortOrder: Number(value(form, "sortOrder")),
    examWeightPercent: value(form, "examWeightPercent"),
    outlineVerifiedAt: value(form, "outlineVerifiedAt"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await saveCategory(
      await adminActor(),
      parsed.data,
      value(form, "id") || undefined,
    );
    revalidatePath("/admin/categories");
    return { success: "カテゴリを保存しました", noticeId: randomUUID() };
  } catch {
    return {
      error: "保存できませんでした。資格、slug、IDを確認してください。",
    };
  }
}
export async function deleteCategoryAction(form: FormData) {
  await deleteCategory(await adminActor(), value(form, "id"));
  revalidatePath("/admin/categories");
}

export async function saveQuestionAction(
  _state: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  let raw: unknown;
  try {
    raw = JSON.parse(value(form, "payload"));
  } catch {
    return { error: "入力データが不正です。" };
  }
  const parsed = questionInputSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    const id = value(form, "id");
    if (id) await updateAdminQuestion(await editorActor(), id, parsed.data);
    else await createAdminQuestion(await editorActor(), parsed.data);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "保存できませんでした。",
    };
  }
  revalidatePath("/admin/questions");
  redirect("/admin/questions");
}
export async function archiveQuestionAction(form: FormData) {
  await archiveAdminQuestion(await adminActor(), value(form, "id"));
  revalidatePath("/admin/questions");
}

export async function savePhase22ReviewDecisionAction(form: FormData) {
  const parsed = phase22ReviewDecisionSchema.safeParse({
    questionId: value(form, "questionId"),
    version: Number(value(form, "version")),
    decision: value(form, "decision"),
    note: value(form, "note"),
  });
  if (!parsed.success) throw new Error("INVALID_REVIEW_DECISION");
  await setPhase22ReviewDecision(await adminActor(), parsed.data);
  revalidatePath("/admin/questions/phase20");
}

export async function publishPhase22QuestionsAction(form: FormData) {
  let raw: unknown;
  try {
    raw = JSON.parse(value(form, "payload"));
  } catch {
    throw new Error("INVALID_PUBLISH_PAYLOAD");
  }
  const parsed = phase22PublishSchema.safeParse(raw);
  if (!parsed.success) throw new Error("INVALID_PUBLISH_PAYLOAD");
  await publishPhase22Questions(await adminActor(), parsed.data);
  revalidatePath("/admin/questions/phase20");
  revalidatePath("/mock-exams");
  redirect("/admin/questions/phase20?published=1");
}

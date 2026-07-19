import { notFound } from "next/navigation";
import { QuestionEditor } from "@/features/admin/question-editor";
import { requireEditorOrAdmin } from "@/lib/permissions";
import {
  AdminServiceError,
  getAdminQuestion,
  listCategories,
  listCertifications,
} from "@/services/admin-service";
export default async function Page({
  params,
}: {
  params: Promise<{ questionId: string }>;
}) {
  const user = await requireEditorOrAdmin();
  const actor = { id: user.id, role: user.role };
  const { id } = { id: (await params).questionId };
  let item;
  try {
    item = await getAdminQuestion(actor, id);
  } catch (e) {
    if (e instanceof AdminServiceError) notFound();
    throw e;
  }
  const [certs, categories] = await Promise.all([
    listCertifications(actor),
    listCategories(actor),
  ]);
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold">問題を編集</h1>
      <QuestionEditor
        actorRole={user.role}
        certifications={certs}
        categories={categories}
        initial={{
          id: item.id,
          version: item.version,
          certificationId: item.certificationId,
          categoryId: item.categoryId,
          questionText: item.questionText,
          questionType: item.questionType,
          difficulty: item.difficulty,
          explanation: item.explanation,
          sourceUrl: item.sourceUrl ?? "",
          sourceNote: item.sourceNote ?? "",
          verifiedAt: item.verifiedAt?.toISOString().slice(0, 10) ?? "",
          status: item.status,
          tags: item.tags.map((x) => x.tag.name),
          isMockExamEligible: item.isMockExamEligible,
          mockExamWeight: item.mockExamWeight,
          choices: item.choices.map((x) => ({
            choiceText: x.choiceText,
            isCorrect: x.isCorrect,
            explanation: x.explanation ?? "",
            sortOrder: x.sortOrder,
          })),
        }}
      />
    </main>
  );
}

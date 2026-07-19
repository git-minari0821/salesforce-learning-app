import { QuestionEditor } from "@/features/admin/question-editor";
import { requireEditorOrAdmin } from "@/lib/permissions";
import { listCategories, listCertifications } from "@/services/admin-service";
export default async function Page() {
  const user = await requireEditorOrAdmin();
  const actor = { id: user.id, role: user.role };
  const [certs, categories] = await Promise.all([
    listCertifications(actor),
    listCategories(actor),
  ]);
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold">問題を新規登録</h1>
      <QuestionEditor
        actorRole={user.role}
        certifications={certs}
        categories={categories}
        initial={{
          certificationId: certs[0]?.id ?? "",
          categoryId:
            categories.find((c) => c.certificationId === certs[0]?.id)?.id ??
            "",
          questionText: "",
          questionType: "SINGLE",
          difficulty: "MEDIUM",
          explanation: "",
          sourceUrl: "",
          sourceNote: "",
          verifiedAt: "",
          status: "DRAFT",
          tags: [],
          isMockExamEligible: false,
          mockExamWeight: 1,
          choices: [
            { choiceText: "", isCorrect: true, explanation: "", sortOrder: 1 },
            { choiceText: "", isCorrect: false, explanation: "", sortOrder: 2 },
          ],
        }}
      />
    </main>
  );
}

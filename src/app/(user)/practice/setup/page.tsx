import { notFound } from "next/navigation";
import { PracticeSetupForm } from "@/features/practice/practice-setup-form";
import { requireUser } from "@/lib/permissions";
import { getPublishedCertificationDetail } from "@/repositories/certification-repository";

export default async function PracticeSetupPage({
  searchParams,
}: {
  searchParams: Promise<{
    certificationId?: string;
    categoryId?: string;
    target?: string;
  }>;
}) {
  const user = await requireUser();
  const { certificationId, categoryId, target } = await searchParams;
  if (!certificationId) notFound();
  const certification = await getPublishedCertificationDetail(
    certificationId,
    user.id,
  );
  if (!certification) notFound();
  const initialCategoryId = certification.categories.some(
    ({ id }) => id === categoryId,
  )
    ? categoryId
    : undefined;
  const initialTarget = ["ALL", "UNANSWERED", "INCORRECT", "FAVORITE"].includes(
    target ?? "",
  )
    ? (target as "ALL" | "UNANSWERED" | "INCORRECT" | "FAVORITE")
    : "ALL";
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
      <p className="font-medium text-sky-700">{certification.name}</p>
      <h1 className="mt-2 text-3xl font-bold">演習条件</h1>
      <PracticeSetupForm
        certificationId={certification.id}
        initialCategoryId={initialCategoryId}
        initialTarget={initialTarget}
        categories={certification.categories.map((category) => ({
          id: category.id,
          name: category.name,
          questionCount: category.publishedQuestionCount,
        }))}
      />
    </main>
  );
}

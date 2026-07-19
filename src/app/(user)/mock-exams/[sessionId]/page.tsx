import { notFound, redirect } from "next/navigation";
import { MockExamRunner } from "@/features/mock-exam/mock-exam-runner";
import { requireUser } from "@/lib/permissions";
import { getMockExamState, MockExamError } from "@/services/mock-exam-service";

export default async function MockExamPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const user = await requireUser();
  const sessionId = (await params).sessionId;
  let state;
  try {
    state = await getMockExamState(user.id, sessionId);
  } catch (error) {
    if (error instanceof MockExamError) notFound();
    throw error;
  }
  if (state.status !== "IN_PROGRESS")
    redirect(`/mock-exams/${sessionId}/result`);
  return (
    <MockExamRunner initial={JSON.parse(JSON.stringify(state)) as never} />
  );
}

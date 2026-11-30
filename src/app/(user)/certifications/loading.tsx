import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main
      className="mx-auto w-full max-w-[92rem] flex-1 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="資格一覧を読み込み中"
    >
      <Skeleton className="h-9 w-72" />
      <Skeleton className="mt-6 h-56 rounded-3xl" />
      <Skeleton className="mt-10 h-7 w-40" />
      <div className="mt-4 grid gap-2">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-14 rounded-xl" />
        ))}
      </div>
    </main>
  );
}

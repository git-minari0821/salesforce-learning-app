import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block animate-pulse rounded-lg bg-gray-200", className)}
    />
  );
}

export function PageSkeleton() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <span className="sr-only">読み込み中です</span>
      <Skeleton className="h-9 w-56" />
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="rounded-xl border p-5">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="mt-4 h-8 w-20" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-8 h-48 w-full" />
    </main>
  );
}

"use client";
import { ErrorState } from "@/components/states";
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="section shell">
      <ErrorState />
      <button className="button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}

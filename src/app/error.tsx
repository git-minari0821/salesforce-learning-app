"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { CircleAlert } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route error", { digest: error.digest });
  }, [error.digest]);

  return (
    <main className="flex flex-1 items-center justify-center px-4">
      <div className="max-w-md text-center">
        <CircleAlert
          className="mx-auto size-12 text-red-600"
          aria-hidden="true"
        />
        <p className="mt-3 font-medium text-red-700">500</p>
        <h1 className="mt-1 text-2xl font-semibold">問題が発生しました</h1>
        <p className="text-muted-foreground mt-3">
          処理を完了できませんでした。しばらくしてから、もう一度お試しください。
        </p>
        <Button className="mt-6" onClick={reset}>
          もう一度試す
        </Button>
      </div>
    </main>
  );
}

"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled application error", { digest: error.digest });
  }, [error.digest]);
  return (
    <html lang="ja">
      <body className="flex min-h-screen items-center justify-center p-4">
        <main className="max-w-md text-center">
          <p className="font-medium text-red-700">500</p>
          <h1 className="mt-2 text-2xl font-semibold">
            予期しないエラーが発生しました
          </h1>
          <p className="mt-3 text-gray-600">
            安全のため処理を中断しました。時間をおいて再度お試しください。
          </p>
          <button
            type="button"
            className="mt-6 min-h-11 rounded-lg bg-gray-950 px-5 text-white"
            onClick={reset}
          >
            もう一度試す
          </button>
        </main>
      </body>
    </html>
  );
}

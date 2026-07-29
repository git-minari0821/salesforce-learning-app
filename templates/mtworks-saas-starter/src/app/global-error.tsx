"use client";
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body>
        <main>
          <h1>Service unavailable</h1>
          <p>Please try again shortly.</p>
          <button onClick={reset}>Try again</button>
        </main>
      </body>
    </html>
  );
}

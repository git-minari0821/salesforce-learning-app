export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="state">
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  );
}
export function LoadingState() {
  return (
    <div className="state" role="status" aria-live="polite">
      Loading…
    </div>
  );
}
export function ErrorState({
  message = "Something went wrong. Please try again.",
}) {
  return (
    <div className="state error" role="alert">
      {message}
    </div>
  );
}

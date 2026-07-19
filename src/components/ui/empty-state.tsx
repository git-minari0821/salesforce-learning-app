import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-dashed bg-gray-50 px-4 py-10 text-center">
      <Inbox className="mx-auto size-10 text-gray-400" aria-hidden="true" />
      <h2 className="mt-3 text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-gray-600">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </section>
  );
}

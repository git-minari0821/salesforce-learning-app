import { AlertCircle, CheckCircle2 } from "lucide-react";

export function StatusMessage({
  type,
  children,
}: {
  type: "success" | "error";
  children: React.ReactNode;
}) {
  const success = type === "success";
  const Icon = success ? CheckCircle2 : AlertCircle;
  return (
    <p
      role={success ? "status" : "alert"}
      className={`flex items-start gap-2 rounded-lg p-4 text-sm ${
        success ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"
      }`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

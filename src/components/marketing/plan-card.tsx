import { Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import {
  PRO_PURCHASE_AVAILABLE,
  PRO_PURCHASE_UNAVAILABLE_LABEL,
} from "@/lib/billing";
import { cn } from "@/lib/utils";

export function PlanCard({
  name,
  price,
  features,
  recommended = false,
  footer,
}: {
  name: "Free" | "Pro";
  price: string;
  features: readonly string[];
  recommended?: boolean;
  footer?: ReactNode;
}) {
  return (
    <article
      className={cn(
        "relative flex h-full flex-col rounded-3xl border bg-white p-6 shadow-sm",
        recommended && "border-blue-500 ring-2 ring-blue-100",
      )}
    >
      {recommended && (
        <span className="absolute -top-3 left-6 rounded-full bg-blue-700 px-3 py-1 text-xs font-bold text-white">
          おすすめ
        </span>
      )}
      <h2 className="text-xl font-bold">{name}</h2>
      <p className="mt-4 text-4xl font-black tracking-tight">{price}</p>
      <p className="mt-1 text-sm text-slate-500">
        {name === "Pro" ? "月額・税込予定" : "ずっと無料"}
      </p>
      <ul className="mt-6 flex-1 space-y-3 text-sm">
        {features.map((feature) => (
          <li className="flex gap-2 leading-6" key={feature}>
            <Check
              className="mt-1 size-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-7">
        {footer ??
          (recommended && !PRO_PURCHASE_AVAILABLE ? (
            <span
              aria-disabled="true"
              className={cn(
                buttonVariants({ size: "lg", variant: "outline" }),
                "min-h-11 w-full cursor-not-allowed opacity-70",
              )}
            >
              {PRO_PURCHASE_UNAVAILABLE_LABEL}
            </span>
          ) : (
            <Link
              className={cn(
                // variant を1回の呼び出しで決める。default と outline を重ねると
                // default の白文字が残り、白地に白文字で見えなくなる。
                buttonVariants({
                  size: "lg",
                  variant: recommended ? "default" : "outline",
                }),
                "min-h-11 w-full",
              )}
              href={recommended ? "/pricing" : "/login"}
            >
              {recommended ? "Proを始める" : "無料で始める"}
            </Link>
          ))}
      </div>
    </article>
  );
}

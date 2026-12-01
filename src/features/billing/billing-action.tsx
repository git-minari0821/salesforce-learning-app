"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import {
  PRO_PURCHASE_AVAILABLE,
  PRO_PURCHASE_UNAVAILABLE_LABEL,
  PRO_PURCHASE_UNAVAILABLE_NOTE,
} from "@/lib/billing";

export function BillingAction({
  action,
  configured,
}: {
  action: "LOGIN" | "CHECKOUT" | "PORTAL";
  configured: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  if (action !== "PORTAL" && !PRO_PURCHASE_AVAILABLE)
    return (
      <div>
        <Button className="min-h-11 w-full" disabled aria-disabled="true">
          {PRO_PURCHASE_UNAVAILABLE_LABEL}
        </Button>
        <p className="mt-2 text-xs text-slate-600">
          {PRO_PURCHASE_UNAVAILABLE_NOTE}
        </p>
      </div>
    );
  if (action === "LOGIN")
    return (
      <Link
        href="/login?callbackUrl=%2Fpricing"
        className={cn(buttonVariants({ size: "lg" }), "min-h-11 w-full")}
      >
        Proを始める
      </Link>
    );
  const label = action === "CHECKOUT" ? "Proを始める" : "契約を管理";
  return (
    <div>
      <Button
        className="min-h-11 w-full"
        disabled={pending || !configured}
        onClick={async () => {
          if (pending) return;
          setPending(true);
          setError("");
          try {
            trackEvent(
              action === "CHECKOUT" ? "purchase_click" : "open_customer_portal",
              { source_page: "/pricing" },
            );
            const response = await fetch(
              action === "CHECKOUT"
                ? "/api/stripe/checkout"
                : "/api/stripe/portal",
              { method: "POST" },
            );
            const body = await response.json();
            if (!response.ok || typeof body.url !== "string") throw new Error();
            window.location.assign(body.url);
          } catch {
            setError(
              configured
                ? "決済サービスへ接続できませんでした。時間をおいて再度お試しください。"
                : "Stripeサンドボックスは現在設定中です。",
            );
            setPending(false);
          }
        }}
      >
        {pending ? "接続中…" : label}
      </Button>
      {!configured && (
        <p className="mt-2 text-xs text-amber-700">
          Stripeサンドボックス設定後に利用できます。
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

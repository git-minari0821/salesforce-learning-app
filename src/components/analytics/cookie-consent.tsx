"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import {
  ANALYTICS_CONSENT_CHANGED_EVENT,
  ANALYTICS_CONSENT_OPEN_EVENT,
  getAnalyticsConsent,
  setAnalyticsConsent,
} from "@/lib/analytics";

export function CookieConsent() {
  const titleId = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setOpen(getAnalyticsConsent() === null),
      0,
    );
    const openSettings = () => setOpen(true);
    const closeAfterChoice = () => setOpen(false);
    const closeSettingsWithEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && getAnalyticsConsent() !== null) {
        setOpen(false);
      }
    };
    window.addEventListener(ANALYTICS_CONSENT_OPEN_EVENT, openSettings);
    window.addEventListener(ANALYTICS_CONSENT_CHANGED_EVENT, closeAfterChoice);
    window.addEventListener("keydown", closeSettingsWithEscape);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(ANALYTICS_CONSENT_OPEN_EVENT, openSettings);
      window.removeEventListener(
        ANALYTICS_CONSENT_CHANGED_EVENT,
        closeAfterChoice,
      );
      window.removeEventListener("keydown", closeSettingsWithEscape);
    };
  }, []);

  if (!open) return null;

  return (
    <section
      aria-labelledby={titleId}
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:inset-x-6"
      role="dialog"
    >
      <h2 className="font-bold text-slate-950" id={titleId}>
        Cookieの利用について
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        必須Cookieはログインなどの基本機能に利用します。同意いただいた場合のみ、サービス改善のため匿名のアクセス解析を有効にします。詳しくは
        <Link className="text-blue-700 underline" href="/cookies">
          Cookieポリシー
        </Link>
        をご確認ください。
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <button
          className="min-h-11 rounded-lg border px-5 font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          onClick={() => setAnalyticsConsent("necessary")}
          type="button"
        >
          必須Cookieのみ
        </button>
        <button
          className="min-h-11 rounded-lg bg-blue-700 px-5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          onClick={() => setAnalyticsConsent("analytics")}
          type="button"
        >
          Analyticsを許可
        </button>
      </div>
    </section>
  );
}

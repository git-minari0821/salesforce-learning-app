"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  ["/dashboard", "ダッシュボード"],
  ["/certifications", "資格"],
  ["/mock-exams", "模試"],
  ["/history", "履歴"],
  ["/review", "復習"],
  ["/pricing", "料金"],
  ["/account", "アカウント"],
] as const;

export function UserNav({ canManage }: { canManage: boolean }) {
  const pathname = usePathname();
  const allLinks = [
    ...links,
    ...(canManage ? ([["/admin", "管理"]] as const) : []),
  ];
  return (
    <>
      <details className="relative lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-lg border px-3 text-xs font-bold">
          メニュー
        </summary>
        <nav
          aria-label="モバイルナビゲーション"
          className="absolute top-12 right-0 z-50 grid w-52 rounded-xl border bg-white p-2 shadow-xl"
        >
          {allLinks.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={
                pathname === href || pathname.startsWith(`${href}/`)
                  ? "page"
                  : undefined
              }
              className="flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold hover:bg-blue-50"
            >
              {label}
            </Link>
          ))}
        </nav>
      </details>
      <nav
        aria-label="メインナビゲーション"
        className="hidden items-center gap-1 lg:flex"
      >
        {allLinks.map(([href, label]) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700",
                active
                  ? "bg-blue-50 text-blue-800"
                  : "text-slate-700 hover:bg-slate-50",
              )}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

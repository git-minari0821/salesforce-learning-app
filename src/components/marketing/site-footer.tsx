import Link from "next/link";
import { CookieSettingsButton } from "@/components/analytics/cookie-settings-button";
import { APP_NAME } from "@/lib/brand";

const links = [
  ["/pricing", "料金プラン"],
  ["/terms", "利用規約"],
  ["/privacy", "プライバシー"],
  ["/cookies", "Cookieポリシー"],
  ["/legal", "特定商取引法に基づく表記"],
  ["/contact", "お問い合わせ"],
  ["/certifications", "対応資格"],
] as const;

export function SiteFooter() {
  return (
    <footer className="overflow-x-hidden border-t bg-slate-50 px-4 py-10 text-sm text-slate-600">
      <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-[1fr_auto]">
        <div>
          <p className="font-bold text-slate-900">{APP_NAME}</p>
          <p className="mt-2 max-w-xl leading-6">
            Salesforce、AWS、Azure、Google
            Cloud、OutSystemsなど各資格の提供元とは関係のない、オリジナル問題による非公式学習サービスです。
          </p>
          <p className="mt-2">© 2026 {APP_NAME}</p>
        </div>
        <nav
          aria-label="フッターナビゲーション"
          className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-4 gap-y-3"
        >
          {links.map(([href, label]) => (
            <Link
              className="min-w-0 rounded break-words text-blue-700 hover:underline focus-visible:outline-2"
              href={href}
              key={href}
            >
              {label}
            </Link>
          ))}
          <CookieSettingsButton />
        </nav>
      </div>
    </footer>
  );
}

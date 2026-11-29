import Link from "next/link";
import { HeaderFrame } from "@/components/layout/header-frame";
import { UserHeader } from "@/components/layout/user-header";
import { buttonVariants } from "@/components/ui/button";
import { APP_NAME, APP_SHORT_NAME } from "@/lib/brand";
import { getActiveActor } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const brandClassName =
  "flex min-h-11 shrink-0 items-center rounded-md font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2";

function BrandLink() {
  return (
    <Link
      aria-label={`${APP_NAME} トップへ`}
      className={brandClassName}
      href="/"
    >
      <span className="hidden sm:inline">{APP_NAME}</span>
      <span className="text-sm sm:hidden">{APP_SHORT_NAME}</span>
    </Link>
  );
}

export async function SiteHeader() {
  const actor = await getActiveActor();

  const marketing = (
    <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-2 px-3 sm:px-6">
      <BrandLink />
      <nav
        aria-label="マーケティングナビゲーション"
        className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2"
      >
        <Link
          className="hidden min-h-11 items-center rounded-md px-2 text-sm font-medium hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-none md:flex"
          href="/certifications"
        >
          対応資格
        </Link>
        <Link
          className="hidden min-h-11 items-center rounded-md px-2 text-sm font-medium hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-none sm:flex"
          href="/pricing"
        >
          料金
        </Link>
        <Link
          className="hidden min-h-11 items-center rounded-md px-2 text-sm font-medium hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-none lg:flex"
          href="/contact"
        >
          お問い合わせ
        </Link>
        {!actor && (
          <Link
            className="hidden min-h-11 items-center rounded-md px-2 text-sm font-medium hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-none md:flex"
            href="/login"
          >
            ログイン
          </Link>
        )}
        <Link
          className={cn(
            buttonVariants(),
            "min-h-11 bg-blue-700 px-3 hover:bg-blue-800 sm:px-4",
          )}
          href={actor ? "/dashboard" : "/login"}
        >
          {actor ? "ダッシュボードへ" : "無料で始める"}
        </Link>
      </nav>
    </div>
  );

  const learning = (
    <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:h-16 sm:px-6">
      <BrandLink />
      <UserHeader />
    </div>
  );

  return <HeaderFrame learning={learning} marketing={marketing} />;
}

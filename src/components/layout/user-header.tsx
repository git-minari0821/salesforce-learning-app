import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { getActiveActor } from "@/lib/permissions";
import { UserNav } from "@/components/layout/user-nav";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export async function UserHeader() {
  const actor = await getActiveActor();
  if (!actor)
    return (
      <nav
        className="ml-auto flex items-center gap-1"
        aria-label="公開ナビゲーション"
      >
        <Link
          className="hidden min-h-11 items-center px-2 text-sm font-semibold sm:flex"
          href="/certifications"
        >
          対応資格
        </Link>
        <Link
          className="hidden min-h-11 items-center px-2 text-sm font-semibold sm:flex"
          href="/pricing"
        >
          料金
        </Link>
        <Link
          className={cn(buttonVariants({ variant: "outline" }), "min-h-11")}
          href="/login"
        >
          ログイン
        </Link>
      </nav>
    );
  return (
    <div className="ml-auto flex min-w-0 items-center gap-2 text-xs sm:gap-3 sm:text-sm">
      <UserNav canManage={actor.role === "EDITOR" || actor.role === "ADMIN"} />
      <span className="hidden text-gray-500 sm:inline">{actor.email}</span>
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <Button
          size="xs"
          variant="outline"
          type="submit"
          className="sm:h-7 sm:px-2.5"
        >
          ログアウト
        </Button>
      </form>
    </div>
  );
}

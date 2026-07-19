import Link from "next/link";
import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { getActiveActor } from "@/lib/permissions";

export async function UserHeader() {
  const actor = await getActiveActor();
  if (!actor) return null;
  return (
    <div className="ml-auto flex min-w-0 items-center gap-2 text-xs sm:gap-4 sm:text-sm">
      <Link href="/dashboard" className="hidden sm:inline">
        ダッシュボード
      </Link>
      <Link href="/certifications">資格</Link>
      <Link href="/mock-exams">模試</Link>
      <Link href="/history">履歴</Link>
      <Link href="/review" className="hidden sm:inline">
        復習
      </Link>
      {(actor.role === "EDITOR" || actor.role === "ADMIN") && (
        <Link href="/admin">管理</Link>
      )}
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

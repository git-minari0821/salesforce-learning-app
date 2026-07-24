import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { getActiveActor } from "@/lib/permissions";
import { UserNav } from "@/components/layout/user-nav";

export async function UserHeader() {
  const actor = await getActiveActor();
  if (!actor) return null;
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

import { requireAdmin } from "@/lib/permissions";
import { userListQuerySchema } from "@/schemas/user-admin";
import { listManagedUsers } from "@/services/user-admin-service";
import { UserManager } from "@/features/admin/user-manager";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdmin();
  const raw = await searchParams;
  const parsed = userListQuerySchema.parse({
    q: typeof raw.q === "string" ? raw.q : undefined,
    role: typeof raw.role === "string" ? raw.role : undefined,
    active: typeof raw.active === "string" ? raw.active : undefined,
    page: typeof raw.page === "string" ? raw.page : undefined,
  });
  const result = await listManagedUsers(actor, parsed);
  return (
    <UserManager
      actorId={actor.id}
      filters={parsed}
      result={JSON.parse(JSON.stringify(result))}
    />
  );
}

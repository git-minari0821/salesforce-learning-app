import Link from "next/link";
import { requireAdmin } from "@/lib/permissions";
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return (
    <main className="section shell">
      <nav className="actions" aria-label="Admin navigation">
        <Link href="/admin">Overview</Link>
        <Link href="/admin/users">Users</Link>
        <Link href="/admin/subscriptions">Subscriptions</Link>
        <Link href="/admin/audit-logs">Audit logs</Link>
      </nav>
      {children}
    </main>
  );
}

import Link from "next/link";
import { requireUser } from "@/lib/permissions";
export default async function DashboardPage() {
  const user = await requireUser();
  return (
    <main className="section shell">
      <h1>Dashboard</h1>
      <p className="muted">Welcome{user.name ? `, ${user.name}` : ""}.</p>
      <div className="grid">
        <article className="card">
          <h2>Account</h2>
          <p>Review your profile and plan.</p>
          <Link className="button" href="/account">
            Open account
          </Link>
        </article>
        <article className="card">
          <h2>Your feature</h2>
          <p>Replace this card with the first workflow for your service.</p>
        </article>
      </div>
    </main>
  );
}

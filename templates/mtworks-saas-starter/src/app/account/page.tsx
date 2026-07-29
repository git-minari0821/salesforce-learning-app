import { getPlanConfig } from "@/lib/billing";
import { requireUser } from "@/lib/permissions";
export default async function AccountPage() {
  const user = await requireUser();
  const plan = getPlanConfig();
  return (
    <main className="section shell">
      <h1>Account</h1>
      <div className="card">
        <h2>Profile</h2>
        <p>{user.name ?? "Name not set"}</p>
        <p className="muted">Your email is managed by the identity provider.</p>
        <h2>Plan</h2>
        <p>Free · {plan.name} Sandbox available after setup</p>
        <p className="notice">
          Billing enforcement is off. Follow the Sandbox guide before enabling
          any commercial flow.
        </p>
      </div>
    </main>
  );
}

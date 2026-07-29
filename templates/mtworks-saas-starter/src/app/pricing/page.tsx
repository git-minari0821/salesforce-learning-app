import Link from "next/link";
import { getPlanConfig } from "@/lib/billing";
export default function PricingPage() {
  const plan = getPlanConfig();
  return (
    <main className="section shell">
      <h1>Pricing</h1>
      <p className="notice">
        Sandbox billing is disabled by default. Configure and verify the plan
        before launch.
      </p>
      <div className="grid">
        <article className="card">
          <h2>Free</h2>
          <p>Core access for evaluation.</p>
        </article>
        <article className="card">
          <h2>{plan.name}</h2>
          <p>¥{plan.displayPriceJpy.toLocaleString()} / month</p>
          <Link className="button" href="/account">
            Manage plan
          </Link>
        </article>
      </div>
    </main>
  );
}

import { db } from "@/lib/db";
export default async function SubscriptionsPage() {
  const count = await db.billingSubscription.count();
  return (
    <>
      <h1>Subscriptions</h1>
      <div className="card">
        <p>{count} synchronized subscription records.</p>
        <p className="muted">
          Never display card details; Stripe remains the system of record.
        </p>
      </div>
    </>
  );
}

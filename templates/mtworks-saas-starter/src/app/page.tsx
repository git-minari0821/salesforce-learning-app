import Link from "next/link";
import { auth } from "@/auth";
import { getAppConfig } from "@/lib/env";

export default async function HomePage() {
  const session = await auth();
  const config = getAppConfig();
  return (
    <main>
      <section className="hero">
        <div className="shell">
          <p className="muted">Reusable, secure, and ready to customize</p>
          <h1>Launch {config.name} with a dependable foundation.</h1>
          <p>
            Authentication, billing, administration, AI usage tracking, and
            operational guidance are organized without business-specific
            assumptions.
          </p>
          <div className="actions">
            <Link className="button" href={session ? "/dashboard" : "/login"}>
              {session ? "Open dashboard" : "Get started"}
            </Link>
            <Link className="button secondary" href="/pricing">
              View pricing
            </Link>
          </div>
        </div>
      </section>
      <section className="section shell">
        <div className="grid">
          {["Secure by default", "Composable services", "Operations ready"].map(
            (title) => (
              <article className="card" key={title}>
                <h2>{title}</h2>
                <p className="muted">
                  Clear boundaries make each capability easier to replace and
                  maintain.
                </p>
              </article>
            ),
          )}
        </div>
      </section>
    </main>
  );
}

import Link from "next/link";
import { auth, signOut } from "@/auth";
import { getAppConfig } from "@/lib/env";

export async function SiteHeader() {
  const session = await auth();
  const config = getAppConfig();
  return (
    <header className="site-header">
      <div className="shell nav">
        <Link className="brand" href="/">
          {config.name}
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/pricing">Pricing</Link>
          {session?.user ? (
            <>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/account">Account</Link>
              {session.user.role === "ADMIN" ? (
                <Link href="/admin">Admin</Link>
              ) : null}
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/" });
                }}
              >
                <button className="link-button" type="submit">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link href="/login">Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}

import { signIn } from "@/auth";
import { isAuthConfigured } from "@/lib/env";
export default function LoginPage() {
  const ready = isAuthConfigured();
  return (
    <main className="section shell">
      <div className="card">
        <h1>Sign in</h1>
        {ready ? (
          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: "/dashboard" });
            }}
          >
            <button className="button" type="submit">
              Continue with Google
            </button>
          </form>
        ) : (
          <p className="notice">
            Authentication is not configured. Copy .env.example, add development
            credentials, and restart the server.
          </p>
        )}
      </div>
    </main>
  );
}

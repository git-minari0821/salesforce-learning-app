import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import { getActiveActor } from "@/lib/permissions";

export default async function LoginPage() {
  if (await getActiveActor()) redirect("/dashboard");
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <section className="w-full max-w-md rounded-xl border bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">ログイン</h1>
        <p className="text-muted-foreground mt-2">
          社内のGoogleアカウントで続行してください。
        </p>
        <form
          className="mt-6"
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/dashboard" });
          }}
        >
          <Button className="w-full" type="submit">
            Googleでログイン
          </Button>
        </form>
      </section>
    </main>
  );
}

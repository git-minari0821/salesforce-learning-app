import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import { getActiveActor } from "@/lib/permissions";
import { safeCallbackUrl } from "@/lib/safe-callback-url";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}) {
  const callbackUrl = safeCallbackUrl((await searchParams).callbackUrl);
  if (await getActiveActor()) redirect(callbackUrl);
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <section className="w-full max-w-md rounded-xl border bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">ログイン</h1>
        <p className="text-muted-foreground mt-2">
          Googleアカウントでログインすると、学習履歴や復習の進捗を保存できます。
        </p>
        <form
          className="mt-6"
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: callbackUrl });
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

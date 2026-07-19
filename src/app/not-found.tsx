import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-4">
      <div className="text-center">
        <p className="font-medium text-sky-700">404</p>
        <h1 className="mt-2 text-3xl font-semibold">ページが見つかりません</h1>
        <p className="text-muted-foreground mt-3">
          URLが正しいか確認するか、トップページへ戻ってください。
        </p>
        <Button className="mt-6" render={<Link href="/" />}>
          トップページへ戻る
        </Button>
      </div>
    </main>
  );
}

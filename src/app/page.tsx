import {
  ArrowRight,
  BookOpen,
  ChartNoAxesCombined,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import Link from "next/link";

const features = [
  {
    icon: BookOpen,
    title: "反復演習",
    description: "単一選択・複数選択の問題に繰り返し取り組めます。",
  },
  {
    icon: ChartNoAxesCombined,
    title: "学習の可視化",
    description: "回答履歴から正答率や苦手分野を確認できます。",
  },
  {
    icon: ShieldCheck,
    title: "品質管理",
    description: "管理者レビュー済みのオリジナル問題を提供します。",
  },
];

export default function Home() {
  return (
    <main className="to-background flex flex-1 items-center bg-gradient-to-b from-sky-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <div className="max-w-3xl">
          <p className="mb-4 font-medium text-sky-700">
            Salesforce認定資格を、着実に。
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            学びを積み重ね、苦手を強みに変える。
          </h1>
          <p className="text-muted-foreground mt-6 max-w-2xl text-lg leading-8">
            分野別の問題演習、詳しい解説、学習履歴をひとつにまとめた社内向け学習プラットフォームです。
          </p>
          <Button className="mt-8" size="lg" render={<Link href="/login" />}>
            ログインして始める <ArrowRight aria-hidden="true" />
          </Button>
        </div>
        <section
          aria-label="主な特徴"
          className="mt-16 grid gap-4 md:grid-cols-3"
        >
          {features.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="bg-card rounded-xl border p-6 shadow-sm"
            >
              <Icon className="mb-4 size-6 text-sky-700" aria-hidden="true" />
              <h2 className="font-semibold">{title}</h2>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                {description}
              </p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}

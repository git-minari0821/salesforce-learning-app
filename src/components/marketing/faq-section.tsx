import { safeJsonLd } from "@/lib/seo";

export const faqItems = [
  [
    "各資格の提供元（Salesforce・AWSなど）の公式サービスですか？",
    "いいえ。Salesforce、AWS、Azure、Google Cloud、OutSystemsなど各資格の提供元とは関係のない非公式の資格学習サービスです。",
  ],
  [
    "無料で利用できますか？",
    "現在は課金制御を有効にしておらず、公開中の学習機能を無料で試せます。",
  ],
  [
    "どの資格に対応していますか？",
    "資格一覧ページで、公開中の資格と今後対応予定の資格を確認できます。",
  ],
  [
    "問題は実際の試験問題ですか？",
    "いいえ。試験ダンプや流出問題は使用せず、試験範囲を参考にしたオリジナル問題です。",
  ],
  [
    "模試はどのように出題されますか？",
    "公開・検証済みの問題から資格設定に沿って抽出し、模試開始時にAI生成は行いません。",
  ],
  [
    "解説の品質は確認されていますか？",
    "コード検証とレビューを実施していますが、最終確認には各資格の公式資料をご利用ください。",
  ],
  [
    "合格を保証しますか？",
    "いいえ。本サービスは学習支援を目的としており、試験合格を保証するものではありません。",
  ],
  [
    "誤りを見つけた場合はどうすればよいですか？",
    "回答後の問題報告、またはお問い合わせフォームからご連絡ください。",
  ],
  [
    "ログインには何を使いますか？",
    "Google OAuthを使用します。パスワードを本サービスへ保存しません。",
  ],
  [
    "個人情報はどのように扱われますか？",
    "認証・学習履歴・問い合わせ対応など、明示した目的の範囲で取り扱います。",
  ],
  [
    "β版へ参加できますか？",
    "β版案内ページから申請できます。提供内容は変更・停止される場合があります。",
  ],
  [
    "解約や料金について確認できますか？",
    "料金ページとアカウント画面で確認できます。現在はStripe Sandboxで、実課金は行いません。",
  ],
  [
    "スマートフォンで利用できますか？",
    "はい。375px幅を含むスマートフォン、タブレット、PCに対応しています。",
  ],
  [
    "Cookie設定を後から変更できますか？",
    "はい。フッターの「Cookie設定」からいつでも変更できます。",
  ],
] as const;

export function FaqSection() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  return (
    <section className="bg-slate-50 px-4 py-16" id="faq">
      <div className="mx-auto max-w-4xl">
        <p className="font-bold text-blue-700">FAQ</p>
        <h2 className="mt-2 text-3xl font-black">よくあるご質問</h2>
        <div className="mt-8 space-y-3">
          {faqItems.map(([question, answer]) => (
            <details
              className="group rounded-xl border bg-white p-5 shadow-sm"
              key={question}
            >
              <summary className="min-h-11 cursor-pointer rounded font-bold focus-visible:outline-2 focus-visible:outline-blue-700">
                {question}
              </summary>
              <p className="mt-3 text-sm leading-7 text-slate-600">{answer}</p>
            </details>
          ))}
        </div>
      </div>
      <script
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        type="application/ld+json"
      />
    </section>
  );
}

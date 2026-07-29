# Security

- Secretはserver-onlyで扱い、`NEXT_PUBLIC_`へ公開しない
- `.env`、logs、test artifactsをGit対象外にする
- Middlewareだけでなくpage / route / serviceで再認可する
- resourceのuserIdをDBで照合しIDORを防止する
- state-changing requestはsame-origin、入力Zod検証、二重送信防止を行う
- callbackとreturn URLはallowlist検証しOpen Redirectを防止する
- outbound URLを固定またはallowlist化しSSRFを防止する
- Webhookはraw body署名検証とevent ID冪等性を維持する
- query builderを使用しSQL文字列連結を避ける
- raw HTMLを描画せず、XSSを防止する
- CSV追加時は数式開始文字をescapeする
- API key、cookie、session、card情報、入力全文をログへ出さない
- security headersを`next.config.ts`で維持する
- rate limitは単一instance用の例。Productionではdurable storeへ置換する

脆弱性は`npm audit`で定期確認し、force fixや未検証major更新を避けます。漏洩時はkey rotate、session失効、影響調査、記録を実施します。

## 初期監査メモ（2026-07-29）

`npm audit`は開発依存を含め17件（High 12 / Moderate 5）、`--omit=dev`でも8件（High 3 / Moderate 5）を報告しました。主因はNext.js配下のPostCSS / sharp、Prisma CLI配下のHono / Valibot、ESLint配下のbrace-expansionです。auditが提示する自動修正はNext.jsの大幅なdowngrade、Prismaの指定範囲外更新、ESLint major更新を伴うため適用していません。公開前に互換修正版の提供状況を再確認し、画像・未信頼CSS入力を受け付けないこと、CLIをruntimeへ含めないことを当面の緩和策とします。

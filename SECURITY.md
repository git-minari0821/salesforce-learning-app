# セキュリティ方針と公開前監査

## 信頼境界

- 保護ページはServer Componentで`requireUser`/`requireAdmin`を実行する。
- Server Action、Route Handler、Serviceでも認証・ロール・所有者を再検証し、Middlewareだけに依存しない。
- Answer、PracticeSession、Favorite、履歴、AI補助解説はログインユーザーIDをDB条件へ含める。
- 管理AI・CSVはADMINだけに限定する。

## 入出力

- JSON、FormData、query、AI出力はZodまたは明示的なallowlistで検証する。
- AI補助解説のMarkdownはraw HTMLを解釈せず、リンクはHTTP/HTTPSだけ許可する。
- Reactの標準エスケープを維持し、`dangerouslySetInnerHTML`を使用しない。
- CSVは5MB/1000行、UTF-8、ヘッダー、型、所属関係を検証し、出力時に数式注入をエスケープする。
- リダイレクト先はアプリ内固定パスまたはサーバー生成IDから構成する。

## 秘密情報とログ

- `.env*`は`.env.example`以外をGit除外する。
- DB URL、OAuth secret、OpenAI key、Cookie、session token、質問全文、AI回答全文をログへ出さない。
- `NEXT_PUBLIC_`には公開Originだけを置く。
- APIエラーは安定したコードを返し、stack、SQL、上流本文を返さない。

## npm audit（2026-07-18）

High/Criticalは0、Moderateは6。直接依存はNext.js、Auth.js、Prisma CLI、間接依存はNext同梱PostCSS、`@prisma/dev`、`@hono/node-server`。npmが提示する修正はNext.js 9、Auth.js 3、Prisma 6へのmajor downgradeで破壊的なため適用していない。PostCSS advisoryは任意CSS文字列化時の問題で、本アプリはユーザーCSSを生成しない。Hono advisoryはPrisma開発CLIの静的配信経路で、本番runtime依存ではない。lockfileを維持し、互換性のある上流修正版が公開されたら通常updateと全試験後に適用する。`npm audit fix --force`は禁止する。

## インシデント連絡

脆弱性や秘密漏洩を検知した場合は公開ログへ値を貼らず、管理者へ非公開経路で連絡し、`RUNBOOK.md`に従って失効・ローテーションする。

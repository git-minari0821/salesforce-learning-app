# セキュリティ方針・監査記録

## Stripe sandbox

- Secret KeyとWebhook Secretはサーバー専用で、`NEXT_PUBLIC_*`へ公開しない。
- Webhookはraw bodyと`Stripe-Signature`を使って署名検証してから処理する。
- Price ID、Customer ID、Subscription ID、金額はクライアント入力を信用しない。
- Checkout / Portalは認証、同一Origin、レート制限、所有者照合を行う。
- event.idを一意保存し、Webhook再送を冪等処理する。
- カード番号、CVC、支払い方法詳細はアプリDB・ログへ保存しない。
- Phase42はtest keyのみ許可し、live keyと課金制御有効化を設定検証で拒否する。

## アプリケーション方針

- 保護ページ、Route Handler、Server Action、Serviceで認証・有効状態・ロール・所有者を再検証し、Middlewareだけに依存しない。
- JSON、FormData、Query、AI出力をZodまたは明示的allowlistで検証する。
- Markdownはraw HTMLを無効にし、Reactの標準エスケープを維持する。
- CSVは5MB・1000行制限、UTF-8検証、数式インジェクション対策を行う。
- `.env*`（`.env.example`を除く）、APIキー、DB URL、Cookie、セッション、質問・AI回答全文をGitや通常ログへ出さない。
- `npm audit fix --force`、無検証のoverride、major downgradeを禁止する。

## Phase24 npm audit詳細（2026-07-24）

`npm audit --json`の集約結果は脆弱性パッケージ10件
（Critical 2 / High 5 / Moderate 3）。調査時点では依存関係を変更していない。

| パッケージ | 現在値・依存種別 | advisory | 本番bundle / 到達可能性 | 修正版・変更リスク・緩和 |
|---|---|---|---|---|
| `next-auth` | 5.0.0-beta.31、直接、dependencies | GHSA-8fpg-xm3f-6cx3（Critical）と`@auth/core`の3件 | 本番Runtime。`auth()`利用のためfail-open系は到達可能性あり。ただし全保護処理でDBロールを再検証 | beta.32。beta内patchだがOAuth・無効ユーザー・全ロールの回帰試験が必要。更新までは多層再認可を維持 |
| `@auth/core` | 0.41.2、間接、dependencies | GHSA-7rqj-j65f-68wh（Critical）、GHSA-xmf8-cvqr-rfgj（High）、GHSA-x445-f3h2-j279（Moderate） | 本番Runtime。Email Providerと`getToken`は未使用。Google単一Providerのため一部経路は低到達 | 0.41.3。Auth.js一式で更新し、単独overrideしない |
| `@auth/prisma-adapter` | 2.11.2、直接、dependencies | `@auth/core`経由（High集約） | 本番Runtimeで利用 | 2.11.3。Auth.js一式で更新 |
| `next` | 16.2.10、直接、dependencies | GHSA-6gpp-xcg3-4w24、GHSA-m99w-x7hq-7vfj、GHSA-89xv-2m56-2m9x、GHSA-68g3-v927-f742、GHSA-4633-3j49-mh5q、GHSA-4c39-4ccg-62r3、GHSA-p9j2-gv94-2wf4、GHSA-q8wf-6r8g-63ch、GHSA-955p-x3mx-jcvp（High/Moderate） | 本番Runtime。App Router / Server Actions利用のためmiddleware bypass、DoS、内部関数情報露出は到達可能性あり。custom server、動的rewrite、ユーザーSVG最適化は未使用 | 16.2.11。patchだが全Server Action/API/E2Eを再試験。更新までは多層再認可と入力上限を維持 |
| `postcss` | 8.4.31、Nextの間接依存 | GHSA-qx2v-qp2m-jg93（Moderate）、GHSA-6g55-p6wh-862q（High） | 主にbuild時。ユーザー入力CSSを処理しないためリモート到達性は低い | Next 16.2.11経由で解消予定。単独overrideしない |
| `sharp` | 0.34.5、Nextの間接optional依存 | GHSA-f88m-g3jw-g9cj / CVE-2026-33327、CVE-2026-33328、CVE-2026-35590、CVE-2026-35591（High） | 本番依存に存在するが、ユーザー提供画像の最適化経路は未使用で到達性は低い | 0.35.0以上（候補0.35.3）。Next更新と合わせて画像/build回帰試験 |
| `prisma` | 7.8.0、直接、devDependencies | `@prisma/dev`/Hono経由（Moderate集約） | CLI・build用。本番アプリRuntimeには含まれない | 7.9.0。minor。Client/adapterと揃え、generate/validate/status/buildを再試験 |
| `@prisma/dev` | 0.24.3、Prisma CLIの間接依存 | Hono経由（Moderate集約） | 開発CLIのみ。本番HTTP経路から到達不可 | Prisma 7.9.0で0.24.14へ更新 |
| `@hono/node-server` | 1.19.11、Prisma CLIの間接依存 | GHSA-92pp-h63x-v22m、GHSA-frvp-7c67-39w9（Moderate） | Prisma開発CLIの静的ファイル処理。本番Runtimeから到達不可 | Prisma 7.9.0で1.19.15へ更新。CLIを外部公開しない |
| `fast-uri` | 3.1.3、AJV等の間接依存 | GHSA-v2hh-gcrm-f6hx（High） | 主に開発ツールのURI検証。アプリのリクエスト処理から直接呼ばない | 3.1.4で修正。依存元更新で解消し無条件overrideしない |

### 安全な修正候補と承認事項

10件すべてに非majorの修正版がある。ただし相互依存を保つため、次の3組を
個別承認後に適用して全回帰試験する。

1. Next.js: `next` / `eslint-config-next` 16.2.11（PostCSS・sharpを含む）
2. Auth.js: `next-auth` beta.32 / `@auth/prisma-adapter` 2.11.3
3. Prisma: `prisma` / `@prisma/client` / adapter 7.9.0（Honoを含む）と、
   依存解決で必要な`fast-uri` 3.1.4

patch/minorでも認証・Server Action・Prisma生成物に影響するため、このPhaseでは
更新しない。`npm audit fix --force`、major downgrade、大規模lockfile更新は行わない。
## Phase27 依存関係更新結果（2026-07-24）

- `next` / `eslint-config-next`: 16.2.10 → 16.2.11
- `next-auth`: 5.0.0-beta.31 → 5.0.0-beta.32
- `@auth/prisma-adapter`: 2.11.2 → 2.11.3（`@auth/core` 0.41.3）
- `fast-uri`: 3.1.3 → 3.1.4
- Prisma 7.9.0は検証時に`find-my-way`の新規High advisoryが増えたため採用せず、
  `prisma` / `@prisma/client` / `@prisma/adapter-pg`を7.8.0へ戻した。
- `npm audit fix --force`、major downgrade、未検証overrideは使用していない。
- auditは更新前 Critical 2 / High 5 / Moderate 3（合計10）から、
  更新後 Critical 0 / High 3 / Moderate 4（合計7）へ改善した。
- 残存項目はNext同梱のPostCSS/Sharp、Prisma開発CLI経由のHono、
  およびそれらの集約表示。2026-07-24時点の互換安定版だけでは全解消できない。
  アプリはユーザー提供CSS・画像最適化・Prisma CLIのHTTP静的配信を公開Runtimeで
  使用しないが、修正版が互換リリースされた時点で再評価する。
# Phase46/47 dependency audit (2026-07-30)

- `npm audit --json`: Critical 0 / High 12 / Moderate 5 (total 17).
- This analytics and SEO phase added no runtime dependency; the audit result is unchanged by the implementation.
- Remaining findings are in the existing Next.js transitive image/CSS toolchain, Auth.js/Next.js dependency chain, ESLint development tooling, and Prisma CLI development tooling.
- Automated fixes propose a major update or downgrade (`eslint` 10, `next` 9.3.3, or `next-auth` 3), so they are not safe patch/minor updates for this application and were not applied.
- `npm audit fix --force`, unverified overrides, and dependency downgrades were not used. Reassess when mutually compatible upstream releases are available.

# Phase A dependency re-audit (2026-11-29, Claude Code)

- 再 audit 時点（更新前）: `npm audit` Critical 2 / High 21 / Moderate 18（計41）。
  2026-07-30 記録（High 12 / Moderate 5）から悪化していた。Critical は `next`（≤16.4.4）と
  `shadcn` → `@modelcontextprotocol/sdk` → `express` → `proxy-addr`。
- 適用した更新（すべて major 以外。`npm audit fix --force`・override・downgrade は使っていない）:

| パッケージ | 更新前 → 更新後 | 狙い |
|---|---|---|
| `next` / `eslint-config-next` | 16.2.11 → 16.4.6 | Critical（本番 Runtime）解消 |
| `zod` | 4.4.3 → 4.6.7 | 直接依存の High 解消 |
| `shadcn` | 4.13.0 → 4.23.1 | MCP SDK / express / proxy-addr（Critical）系の解消 |
| `prisma` / `@prisma/client` / `@prisma/adapter-pg` | 7.8.0 → 7.10.1 | 7.9.0 で見送った advisory を含む範囲（≤7.10.0）を脱出。7.10.1 で新規 advisory 増加なしを確認 |
| `fast-uri`（dev pin） | 3.1.4 → 3.1.9 | 直接依存の High 解消 |

- 更新後: `npm audit` Critical 0 / High 9 / Moderate 9（計18）。
  `npm audit --omit=dev`（本番依存ツリー）は High 6 / Moderate 0。
- 本番ツリーに残る項目と到達可能性:
  - `effect`（`@prisma/client` → `prisma` → `@prisma/config`）: Prisma CLI の設定読込用。アプリのリクエスト処理では使わない。修正は Prisma 側の更新待ち（audit の提案は 6.12.0 への downgrade で不採用）。
  - `nanoid` / `source-map-js`（`next` → `postcss`）: build 時の CSS 処理。ユーザー入力の CSS は処理しない。
  - `systeminformation`（`shadcn` → `@dotenvx/dotenvx`）: shadcn CLI 用。Runtime は `shadcn/tailwind.css` を build 時に読むだけ。
- 開発専用で残す項目: `vitest` / `@vitest/mocker` / `vite`（≤8.1.5）、`typescript-eslint` 系、`brace-expansion`、`minimatch`、`js-yaml`。
  - `vitest` 4.1.12 への更新は npm 10.9.2 の arborist の不具合（`Cannot read properties of null (reading 'edgesOut')`）で依存解決できず、`npm audit fix`（`--force` なし）も同じエラーで止まった。
  - 対策: ローカルの npm を 11 系へ更新してから再試行する（別途）。テストランナーとdev serverは外部に公開しない。
- 回帰確認: lint / type-check / test / build。

# Pre-beta security review（2026-12-01、Claude Code）

ベータ公開前の総点検。本番データと課金設定（`BILLING_ENFORCEMENT_ENABLED` / `PRO_PURCHASE_AVAILABLE`）は変更していない。

## 1. 依存関係の脆弱性

- 更新前: `npm audit` Critical 1 / High 9 / Moderate 9（計19）。`npm audit --omit=dev` は Critical 1 / High 6。
  - Critical は `cross-spawn` 7.0.6（Windows でバッチを起動するときのコマンドインジェクション）。依存元は `eslint`、`prisma` → `@prisma/dev`、`shadcn` → `execa`。すべて CLI 経路で、アプリのリクエスト処理からは呼ばない。
- 適用した更新（既存 semver 範囲内の patch/minor だけ。`npm audit fix --force`・override・downgrade は使っていない）:

| パッケージ | 更新前 → 更新後 | 種別 / 経路 |
|---|---|---|
| `cross-spawn` | 7.0.6 → 7.1.2 | 間接（eslint / Prisma CLI / shadcn CLI） |
| `systeminformation` | 5.31.17 → 5.33.31 | 間接（shadcn → dotenvx） |
| `nanoid` | 3.3.16 → 3.3.20 | 間接（postcss、build 時） |
| `source-map-js` | 1.2.1 → 1.3.0 | 間接（postcss / tailwind、build 時） |
| `brace-expansion` / `minimatch` / `js-yaml` | patch 更新 | 間接（開発ツール） |
| `typescript-eslint` 系 | 8.72.x → 8.74.0 | 間接（開発ツール） |
| `vitest` / `@vitest/mocker` | 4.1.10 → 4.1.12 | 直接 devDependency |
| `vite` | 8.1.5 → 8.4.0 | 間接（vitest / @vitejs/plugin-react、開発のみ） |

  - `vitest` と `vite` は npm 10.9.2 の arborist 不具合（`edgesOut`）で依存を解決できないため、`npx npm@11` で lockfile だけを更新した。そのうえで npm 10.9.2 の `npm ci` でクリーンインストールできることを確認した（Vercel と同じ条件）。lockfileVersion は 3 のまま。
- Auth.js 一式はすでに最新: `next-auth` 5.0.0-beta.32 / `@auth/core` 0.41.3 / `@auth/prisma-adapter` 2.11.3（それぞれ npm の beta / latest）。更新対象はない。
  - 回帰確認として、認証関連の単体テスト（permissions / safe-callback-url / admin・Stripe の route）を実行した。
  - ローカルの本番 build で `/login` が表示され、「Googleでログイン」から `accounts.google.com` へ遷移することも確認した（サインインは完了させていない）。
- 更新後: `npm audit` **Critical 0 / High 3 / Moderate 0（計3）**。`npm audit --omit=dev` も High 3。
- 互換性のある修正版がなく保留する項目（3件とも根本原因は同じ）:

| パッケージ | 経路 | advisory | 到達可能性 | 判断 |
|---|---|---|---|---|
| `effect` ≤3.22.0 | `prisma` → `@prisma/config` | GHSA-7589-6fvf-x4pw（`Schema.TemplateLiteral` の ReDoS） | Prisma CLI が `prisma.config.ts` を読むときだけ使われる。アプリの Runtime（`@prisma/client` + adapter-pg）は `@prisma/config` を読み込まず、ユーザー入力も届かない | 保留。audit が提案するのは `prisma@6.12.0`（major downgrade）なので採用しない。Prisma 7.x の修正版を待つ（8.0 は rc） |
| `@prisma/config` / `prisma` | 同上 | 上記の集約表示 | 同上 | 同上 |

## 2. セキュリティヘッダー（`next.config.ts` / `src/lib/security-headers.ts`）

全ルートに次のヘッダーを付与する:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy`: 使っていない機能をすべて `()` にする。対象は camera / microphone / geolocation / payment / usb / serial / hid / bluetooth / midi / 各種センサー / display-capture / autoplay
- `X-Frame-Options: SAMEORIGIN`
- 強制 CSP: `frame-ancestors 'self'; base-uri 'self'; object-src 'none'`
- `X-Powered-By` は出さない（`poweredByHeader: false`）
- HSTS は Vercel が既定で付与するので、追加していない

**CSP の本体は `Content-Security-Policy-Report-Only` で配信しており、まだ強制していない。** GA4 と Clarity は本番オリジンで Cookie に同意した後にしか読み込まれず、ローカルでは確認できないため。強制に切り替えるときは、`src/lib/security-headers.ts` の `ENFORCE_FULL_CSP` を `true` にする。

- `script-src`: `'self' 'unsafe-inline'`、GA4（googletagmanager）、Clarity、`js.stripe.com`
  - `'unsafe-inline'` が必要なのは、Next.js の inline script（RSC payload / hydration）と、GA4・Clarity の初期化用 inline script を通すため。
  - nonce 方式は採用しない。Proxy で毎リクエスト nonce を発行する必要があり、全ページが動的レンダリングになって静的生成と CDN キャッシュを失うため。XSS への主な防御は、これまでどおり React の標準エスケープと Markdown の raw HTML 無効化。
  - `'unsafe-eval'` と `ws:` は開発時（`NODE_ENV=development`）だけ許可する。
- `connect-src` / `img-src`: GA4（`*.google-analytics.com` / `*.analytics.google.com`）、Clarity（`*.clarity.ms` / `c.bing.com`）、Stripe
- `form-action`: `'self' https://accounts.google.com https://checkout.stripe.com https://billing.stripe.com`。JS 無効時のフォーム POST → 302 リダイレクト（Google ログインと、将来の Stripe Checkout / Portal）に対応するため。
- `frame-src`: `js.stripe.com` / `hooks.stripe.com`（将来の Stripe Elements と 3DS 用）
- OG 画像は同一オリジンの `opengraph-image` なので、`img-src 'self'` で足りる。Vercel Analytics と Speed Insights は導入されていない。
- ローカル確認（`npm run build && next start`）:
  - `/`、`/login`、`/certifications`、`/pricing`、`/certifications/phase28-associate` で、読み込まれたリソースがすべて同一オリジンで、外部 script も iframe もないことを確認した。
  - `securitypolicyviolation` を監視した状態でログインボタンを押し、違反 0 件のまま `accounts.google.com` へ遷移した。
  - 監視が機能していることは、許可外の画像を意図的に読ませて違反が検出されることで確かめた。
- **2026-12-02 に強制へ切り替え（`ENFORCE_FULL_CSP = true`）**: 本番で Cookie 同意（Analyticsを許可）を行い、トップ・資格一覧などで外部オリジンへの読み込みがないこと（同一オリジンのみ）を確認。本番の Vercel には GA4 / Clarity の環境変数（`NEXT_PUBLIC_GA_MEASUREMENT_ID` / `NEXT_PUBLIC_CLARITY_PROJECT_ID`）が未設定のため、現時点で外部の計測スクリプトは読み込まれない（ポリシーでは GTM・GA・Clarity のドメインを許可済み）。Google ログインは `form-action` に accounts.google.com を含み、強制後も本番で OAuth リダイレクトが開始することを確認する。
- **注意**: 将来 GA4 / Clarity の環境変数を設定したときは、本番で Console に CSP 違反が出ないか再確認すること。違反レポートを収集するエンドポイント（report-to）は設置していない。

## 3. レート制限（本番）

- Vercel Production の環境変数に `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` が登録されていることを確認した（名前だけを確認し、値は参照していない。どちらも sensitive）。
- 未設定のときの挙動:
  - `VERCEL_ENV=production` の build では、`assertProductionBuildRequirements` が例外を投げて build が失敗する。既存の正常なデプロイはそのまま残る。
  - それ以外（ローカル / Preview）では、プロセスメモリにフォールバックする。
  - 共有ストアの障害時は、課金・生成・問い合わせを fail-closed（拒否）、学習系を fail-open（許可）にする。
- 適用範囲（キーは SHA-256 でハッシュしてから送信）:

| エンドポイント | ポリシー | キー |
|---|---|---|
| `POST /api/admin/ai-questions/generate` | generation 5回 / 10分（fail-closed） | user id |
| `POST /api/stripe/checkout`・`/api/stripe/portal` | billing 5回 / 10分（fail-closed） | user id |
| `POST /api/contact-inquiries` | contact 5回 / 10分（fail-closed） | IP とメールの両方 |
| `POST /api/practice/sessions/[id]/answers` | answer 60回 / 分 | user id |
| `POST /api/mock-exams/[id]/answers` | mock-exam-answer 120回 / 分 | user id |
| **追加** `POST /api/practice/sessions`・`/api/practice/review-sessions`・`/api/mock-exams` | session-create 30回 / 10分 | user id |
| **追加** `POST /api/question-feedback` | question-feedback 20回 / 10分 | user id |

- 制限を付けずに許容しているもの:
  - `/api/auth/*`: Google OAuth のみで、パスワード総当たりの経路がない
  - `/api/learning-goal`・`/api/questions/[id]/favorite`: 認証必須で、1ユーザーあたり1行の upsert / toggle
  - Stripe webhook: 署名を検証している
  - `/api/health`: 認証不要。DB に `SELECT 1` を発行するだけで、詳細は返さない
  - Server Action（ベータ申込・問い合わせ返信）: 認証必須で、件数も少ない
- `x-forwarded-for` の先頭の値は Vercel が上書きするので、偽装されない前提で使っている。

## 4. 認可インベントリ

すべての入口で、サーバー側が DB 上のロールと有効状態を再検証している。Middleware / Proxy はない。`admin/layout.tsx` の `requireEditorOrAdmin()` は補助にすぎず、各入口が個別に検証している。

- 管理画面（`src/app/admin/**/page.tsx`、16件）
  - `requireEditorOrAdmin()`: `/admin`、`/admin/categories`、`/admin/certifications`、`/admin/questions`、`/admin/questions/new`、`/admin/questions/[id]/edit`
  - `requireAdmin()`: `/admin/users`、`/admin/subscriptions`、`/admin/inquiries`、`/admin/inquiries/[id]`、`/admin/question-feedback`、`/admin/questions/ai-generate`、`/admin/questions/csv`、`/admin/questions/phase20`、`/admin/questions/phase20/confirm`、`/admin/questions/phase23`
- 管理 API（`src/app/api/admin/**/route.ts`、11ファイル）: 全ハンドラーが `getActiveActor()` を呼び（未ログイン・無効ユーザーは 401）、ロールを判定する（403）。
  - ADMIN: ai-questions/generate・save、csv/export・import・preview・template、questions/[id] DELETE、phase20/review、phase23/review、users
  - EDITOR / ADMIN: questions POST、questions/[id] PUT
  - さらに service 層の `assertAdmin` / `assertEditor` で二重に検証する（admin-service、ai-generation、csv-question、phase22 / phase24 review）。
- Server Action
  - `src/app/admin/actions.ts`: 証明書・カテゴリ・フィードバック・Phase22 系は `requireAdmin()`、問題の保存は `requireEditorOrAdmin()`。service 層の assert も通る。
  - `src/app/admin/inquiries/actions.ts`: `requireAdmin()`
  - `src/app/beta/actions.ts`、`src/app/(user)/account/inquiries/actions.ts`: `requireActiveUser()`。問い合わせへの返信は、service が `userId` で所有者を照合する。
  - ログイン / ログアウト: Auth.js の `signIn` / `signOut`
- 修正: `admin/actions.ts` の5つのアクションで、ロール検証を入力のパースより前に移した。
  - 従来は `try/catch` の中で `requireAdmin()` を呼んでいたため、権限不足時の `redirect("/forbidden")` が catch に吸収され、「保存できませんでした」と表示されていた。
  - 書き込み自体は元々発生していなかったが、検証を先に行う形に統一した。
- 改善候補（優先度: 低）: `updateQuestionFeedbackStatus` と `updateInquiryByAdmin` は actor id だけを受け取るため、service 層ではロールを再検証していない（呼び出し元の Server Action は `requireAdmin()` 済み）。他の service と同じく actor を受け取って `assertAdmin` を行う形に揃えるとよい。

## 5. その他の所見

- Vercel Production に `OPENAI_API_KEY` / `OPENAI_MODEL` が残っている。AIチューターの削除以降は使われていない。オーナー判断での削除と、OpenAI 側でのキー失効を推奨する（秘密情報の操作にあたるため、本レビューでは触れていない）。
- 回帰確認: lint / type-check / test / build がすべて成功した。

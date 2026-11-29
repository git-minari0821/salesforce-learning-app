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

# MTWorks 新規サービスチェックリスト

凡例: **[共通]** MTWorks共通、**[固有]** サービスごとに変更、**[本人]** 本人だけが実値設定、**[Codex]** 秘密値なしで委任可、**[直前]** 公開直前に本人確認。

## 企画

- [ ] [固有][本人] 対象利用者、課題、料金、運用責任を定義
- [ ] [共通][Codex] MVPと停止条件を文書化
- [ ] [直前][本人] 商標・コンテンツ権利・課金条件を確認

## GitHub

- [ ] [共通][本人] Private repositoryを作成
- [ ] [共通][Codex] `.gitignore`と秘密情報スキャンを設定
- [ ] [共通][本人] main保護、アクセス権、復旧手段を確認

## ローカル

- [ ] [固有][Codex] Node版・scripts・`.env.example`を整備
- [ ] [本人] `.env.local`へ実値を設定
- [ ] [Codex] format / lint / type-check / test / build

## Supabase

- [ ] [固有][本人] Project、region、DB passwordを作成
- [ ] [本人] Pooler / migration接続をVercelとLocalへ設定
- [ ] [共通][Codex] 非破壊migration、件数比較、validate/status
- [ ] [直前][本人] バックアップ・PITR・Pause条件を確認

## Prisma

- [ ] [Codex] schema、migration、Client生成を整備
- [ ] [Codex] buildではgenerateのみ
- [ ] [本人] Production migration実行を承認
- [ ] [共通] `db push`を本番手順に使わない

## Google OAuth

- [ ] [固有][本人] OAuth Clientとconsent screenを作成
- [ ] [本人] Client SecretをLocal / Vercelへ設定
- [ ] [固有][本人] Production origin / callbackを登録
- [ ] [直前][本人] test/public状態とログインを確認

## OpenAI

- [ ] [固有][本人] 専用Project、key、予算上限を設定
- [ ] [Codex] サーバー専用呼出、Zod、timeout、rate limitを実装
- [ ] [直前][本人] usage・モデル・推定費用を確認
- [ ] [共通] Promptや生成全文を通常ログへ出さない

## Stripe

- [ ] [固有][本人] Sandbox Product / Priceを作成
- [ ] [本人] test Secret / webhook Secretを設定
- [ ] [Codex] Hosted Checkout・署名検証・冪等性を実装
- [ ] [本人] Customer Portalと期間終了時解約を設定
- [ ] [直前][本人] Checkout・Portal・Webhook 200・取消を手動確認
- [ ] [共通] Live切替は別承認。Test / Liveを混在させない

## Vercel

- [ ] [固有][本人] 正しいPrivate repositoryを1つのProjectへ接続
- [ ] [本人] Production / Preview / Development envを設定
- [ ] [Codex] build・HTTP・Runtime Errorを確認
- [ ] [直前][本人] Production domainと最新commitを確認

## 法務

- [ ] [固有][本人] 利用規約、プライバシー、特商法、問い合わせ
- [ ] [本人] 料金、解約、返金、税務、個人情報の扱い
- [ ] [直前][本人] 表示内容と実運用が一致

## セキュリティ

- [ ] [共通][Codex] Secret実値0件、依存監査、所有者・権限テスト
- [ ] [本人] キー保管、2FA、アクセス権、ローテーション手順
- [ ] [直前] `.env`、ログ、test-results、生成物がGit対象外

## テスト

- [ ] [Codex] unit / E2E / build / Prisma validate / diff check
- [ ] [Codex] 375 / 768 / 1280px、Console Error 0
- [ ] [本人] OAuth、Stripe、メール等の外部UIを手動確認

## 本番公開

- [ ] [直前][本人] migration・バックアップ・rollbackを承認
- [ ] [Codex] commit / push / Production deploy
- [ ] [本人] 本番URL、課金、法務、問い合わせを最終確認
- [ ] [共通] seedを無断実行しない

## リリース後監視

- [ ] [Codex] HTTP、Vercel Runtime Error、Webhook結果を確認
- [ ] [本人] Supabase容量・backup、OpenAI usage、Stripe売上・失敗を確認
- [ ] [共通] 障害記録、依存更新、キー棚卸しを定期実施
# Phase45公開準備項目

- [ ] 問い合わせ受付、所有者確認、管理画面、返信運用を確認
- [ ] 個人情報の保有期間と開示・訂正・削除手順を専門家と確定
- [ ] β版の条件、無課金表示、非公式表示を確認
- [ ] `PRODUCTION_LAUNCH_CHECKLIST.md`の必須項目を完了
# Analytics / SEO再利用チェック

- [ ] Analyticsは明示同意後のみ
- [ ] Preview / localhostは計測OFF
- [ ] イベントパラメータをallow-list化
- [ ] 自由入力・User ID・決済IDを送信しない
- [ ] sitemap / robots / canonicalのOriginを統一
- [ ] 非公開・認証ページをnoindex
- [ ] OGP・manifest・faviconを独自ブランドへ差し替え
- [ ] FAQと構造化データの表示内容を一致

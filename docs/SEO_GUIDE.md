# SEO Guide

## 実装範囲

- Next.js Metadata API
- canonical / Open Graph / Twitter Card
- `/sitemap.xml`
- `/robots.txt`
- `/opengraph-image`（1200×630）
- `/manifest.webmanifest`
- favicon / SVG icon
- WebSite / SoftwareApplication / BreadcrumbList / FAQPage JSON-LD
- 公開ページのFAQ・パンくず

## Index対象

`/`, `/pricing`, `/beta`, `/contact`, `/cookies`, `/terms`, `/privacy`,
`/legal`, `/certifications`, 公開資格詳細。

## Noindex・クロール除外

ログイン、ダッシュボード、アカウント、管理、演習、復習、模試、履歴、決済、APIなど、個人状態または認証に依存するURLです。Preview環境の`robots.txt`は全面Disallowです。

## OGP更新

`src/app/opengraph-image.tsx`を編集します。サイズは1200×630を維持し、Salesforce公式ロゴや誤認を招く表現を使用しません。変更後は`/opengraph-image`をPCとスマートフォンで確認します。

## 構造化データ

画面に実際に表示する内容だけをJSON-LDへ含めます。運営者が未確定のため、架空のOrganization情報は出力しません。FAQPageはトップページのFAQと同じデータを使用します。

## Lighthouse

Production相当ビルドを起動し、トップ、資格一覧、料金ページを確認します。目標はPerformance 90、Accessibility 95、Best Practices 95、SEO 100です。未達時は実測値、主因、改善項目をリリース記録へ残します。

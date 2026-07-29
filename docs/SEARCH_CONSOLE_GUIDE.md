# Google Search Console Guide

## 登録手順

1. Google Search ConsoleでURLプレフィックスまたはドメインPropertyを選択する。
2. URLプレフィックスでは`https://salesforce-learning-app.vercel.app`を指定する。
3. HTML meta検証を使う場合、verification値を`NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`へ設定する。
4. Vercel Productionを再デプロイする。
5. ページソースにverification metaが存在することを確認する。
6. `https://salesforce-learning-app.vercel.app/sitemap.xml`を送信する。

ドメインPropertyはDNS変更が必要です。URLプレフィックスはデプロイ済みHTMLによる確認です。今回、実際のProperty作成やDNS変更は行いません。

## 確認項目

- `/robots.txt`がProductionだけ公開URLのクロールを許可
- sitemapとcanonicalがProduction URLで一致
- 公開資格だけがsitemapへ含まれる
- ログイン・管理・学習中URLが含まれない
- URL検査でcanonicalがGoogle選択canonicalと一致
- カバレッジと検索パフォーマンスを週次確認

## 正式公開後

公開初日にトップ・資格一覧・主要資格詳細のインデックス登録をリクエストします。最初の1週間は毎日、その後は週1回、クロールエラー・除外理由・検索クエリを確認します。

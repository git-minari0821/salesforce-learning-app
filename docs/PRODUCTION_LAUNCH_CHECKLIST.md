# 正式公開前チェックリスト

凡例：`Codex`＝実装可能、`本人`＝運営者対応、`専門家`＝有資格者等の確認。`必須`は正式公開前に完了してください。

| 区分 | 項目 | 担当 | 時期 | 状態 |
|---|---|---|---|---|
| サービス仕様 | Free / Pro機能、β期間、SLAを確定 | 本人 | 必須 | TODO |
| 問題品質 | 公開問題の定期再検証と訂正手順 | Codex・本人 | 必須 | 運用あり |
| 法務 | 利用規約、プライバシー、特商法表記の最終確認 | 専門家 | 必須 | TODO |
| バーチャルオフィス | 所在地・郵便受領可否を確認 | 本人・専門家 | 必須 | TODO |
| 問い合わせ | 受付、担当、返信、解決、保管期間を定義 | Codex・本人 | 必須 | 基盤実装 |
| セキュリティ | 権限、IDOR、CSRF、rate limit、秘密値scan | Codex | 必須 | 実施 |
| Stripe Live | Live Product / Price / Webhook、返金・解約手順 | 本人・Codex | 必須 | 未実施 |
| 税務 | 開業、消費税、インボイス、帳簿方法を確認 | 本人・専門家 | 必須 | TODO |
| Vercel | Production env、logs、rollback、利用上限 | Codex・本人 | 必須 | 継続運用 |
| Supabase | backup / PITR、Pooler、容量、復旧演習 | 本人・Codex | 必須 | TODO |
| Google OAuth | consent screen、Production URI、連絡先 | 本人 | 必須 | 要再確認 |
| OpenAI | 予算、rate limit、障害時停止、データ取扱い | 本人・Codex | 必須 | 要再確認 |
| 独自ドメイン | DNS、HTTPS、OAuth / Stripe URI更新 | 本人 | 必須 | TODO |
| SEO | title、description、OGP、robots、sitemap | Codex | 公開後可 | TODO |
| Analytics | 同意、送信項目、保持期間を確定後に導入 | 本人・専門家 | 公開後可 | 未導入 |
| バックアップ | DB backupと復元確認を記録 | 本人 | 必須 | TODO |
| 障害対応 | 500、DB、OAuth、Stripe、AIのRunbook演習 | Codex・本人 | 必須 | 文書あり |
| βテスト | 利用条件、募集、フィードバック、終了告知 | 本人 | 必須 | 受付基盤あり |
| 正式公開 | 法務・課金・問い合わせ・backupのGo/No-Go承認 | 本人 | 必須 | TODO |

## 法務未確定情報

- 販売事業者、運営責任者、所在地、電話番号、問い合わせメール
- 正式販売価格、追加料金、支払時期、提供時期、解約・返金条件、対応環境
- 規約変更方法、準拠法、管轄裁判所
- 個人情報の保有期間、開示・訂正・削除手順
- Google、Stripe、OpenAI、Supabase、Vercelへの外部送信内容

架空値や推測値で埋めず、専門家確認後に公開ページへ反映します。`BILLING_ENFORCEMENT_ENABLED=false`を維持し、Stripe Live設定、法務・税務・運用確定、バックアップ復元演習が終わるまで実課金を開始しません。
# Analytics / SEO公開チェック

- [ ] GA4 Property / Data Stream作成（今回は未実施）
- [ ] Clarity Project作成（今回は未実施）
- [ ] Search Console Property登録（今回は未実施）
- [ ] Production環境変数設定後に再デプロイ
- [x] 同意前Scriptなし
- [x] Preview / localhost計測OFF
- [x] sitemap / robots / canonical / OGP / manifest
- [x] Privacy / Cookieポリシー
- [ ] 公開後にsitemap送信とURL検査

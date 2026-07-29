# Operations Runbook

## 500

request IDとVercel logsを確認し、秘密値を伏せて影響範囲を切り分けます。直前の正常deploymentへrollbackし、原因修正後に再公開します。

## Prisma Client不整合 / DB接続失敗

`prisma generate`、環境変数、pool接続、migration statusを確認します。本番でresetやdb pushは行いません。

## Migration失敗

変更を止め、DB backupと適用履歴を確認します。forward fixを優先し、データ操作が必要なら別途承認を取ります。

## OAuth失敗

Origin、callback、secret、公開URL、host trustを確認します。secret漏洩時はprovider側でrotateします。

## Stripe失敗

Sandbox event履歴、署名secret、event ID、subscription同期を確認します。Webhookは再送可能で、カード情報をログへ出しません。

## AI失敗 / Rate limit

timeout、provider status、usage、rate limitを確認します。API key、入力全文、出力全文は通常ログへ出しません。

## Backupと復旧

Database providerのPITR/backup方針を契約前に決定し、定期的に復元手順を演習します。復旧後は認証、権限、請求同期、監査ログ件数を確認します。

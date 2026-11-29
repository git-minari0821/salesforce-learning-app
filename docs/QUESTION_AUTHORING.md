# 問題の執筆と投入（セッション完結方式）

2026-11-29 にオーナーが決定した方式です。問題の執筆もレビューも Claude Code のセッション内で行い、API は使いません（理由は DECISIONS.md）。以前のハイブリッド方式（API の最終レビュー）のスクリプトは休眠扱いで残しています。

## 全体の流れ

| 段 | 担当 | 費用 | 記録 |
|---|---|---|---|
| 1. 執筆 | Claude Code セッション（公式資料を参照） | なし | `content/authored/<slug>/batch-XX.json`（Git 管理外） |
| 2. 形式チェック・下書き投入 | `scripts/authored-import.ts`（既存の検証コード `codeReview`・`validateGeneratedQuestion`・重複検出） | なし | 合格分を DRAFT 登録。不合格は理由つきで表示 |
| 3. レビュー | 執筆とは別のコンテキスト（サブエージェント／別セッション）の**誤り探し専任**レビュー役。`scripts/session-review.ts export` で書き出した下書きと、公式の試験ガイド・採点基準だけを渡す | なし | `scripts/session-review.ts record` で FinalReviewItem（判定・スコア・理由）に記録し、品質スコアに反映 |
| 4. 書き直し | NEEDS_REVISION の問題は元の下書きを論理削除し、新しい batchLabel で書き直して 2〜3 を繰り返す | なし | — |
| 5. 公開 | `scripts/vendor-cert-publish.ts`（**資格ごとにオーナー承認**） | なし | 公開監査ログ |

公開条件は従来どおり「最終レビューが ACCEPTED 系、かつ品質スコア87以上」です。レビュー役の判定は ACCEPTED（90〜100）／ACCEPTED_WITH_NOTES（軽微な指摘のみ）／NEEDS_REVISION（87未満）／EXCLUDED。

## レビュー結果の書式

```json
{
  "certificationSlug": "google-cloud-digital-leader",
  "reviewerModel": "claude-opus-5-5",
  "reviews": [
    { "questionId": "…", "decision": "ACCEPTED", "score": 92, "reasons": ["…"] }
  ]
}
```

## 執筆ルール（セッション側）

- **オリジナル問題のみ。** 本試験の流出問題・ダンプ・再現問題は扱わない。「本試験で出た」等の表現も禁止（機械チェックで弾く）。
- 出題範囲は公式の試験ガイド（Exam Guide / Study guide / skills measured）に合わせ、分野別・難易度別の配分は `src/services/certification-pipeline-configs.ts` の `categoryTargets` / `difficulties` に従う。
- 事実は公式ドキュメントで確認してから書く。確認した URL を `sourceUrl` に入れる（公式ドメインのみ。任意だが推奨）。
- 価格・上限値・SLA の数値・リージョン提供状況など、変わりやすい数値に正解が依存する問題は書かない。製品名は現行名を使う（例: Microsoft Entra ID）。
- 選択肢は4つ。意味が重ならず、どれももっともらしく、長さと具体性をそろえる（正解だけが長い・詳しいのは不可）。
- SINGLE は正解1つ、MULTIPLE は正解2つ以上で、問題文に必要な数を書く。
- 解説は全体解説（40字以上）と、各選択肢がなぜ正しい／誤りかの解説をつける。
- 1ファイル最大20問。10問ずつ区切って書くと、表現の重複や品質の低下を防ぎやすい。

## JSON の書式

```json
{
  "certificationSlug": "microsoft-azure-fundamentals",
  "batchLabel": "batch-01",
  "authorModel": "claude-opus-5-5",
  "questions": [
    {
      "categorySlug": "cloud-concepts",
      "difficulty": "MEDIUM",
      "questionType": "SINGLE",
      "correctChoiceCount": 1,
      "questionText": "（問題文。20字以上）",
      "explanation": "（全体解説。40字以上）",
      "choices": [
        { "choiceText": "…", "isCorrect": true,  "explanation": "…", "sortOrder": 1 },
        { "choiceText": "…", "isCorrect": false, "explanation": "…", "sortOrder": 2 },
        { "choiceText": "…", "isCorrect": false, "explanation": "…", "sortOrder": 3 },
        { "choiceText": "…", "isCorrect": false, "explanation": "…", "sortOrder": 4 }
      ],
      "tags": ["…"],
      "sourceUrl": "https://learn.microsoft.com/…"
    }
  ]
}
```

- `batchLabel` は英小文字・数字・ハイフンのみ。同じ資格で同じラベルは二度取り込めない。
- `categorySlug` は資格に登録済みの分野 slug（設定の `categories`）。

## コマンド

```powershell
npx tsx scripts/authored-import.ts content/authored/<slug>/batch-01.json --dry-run
```
```powershell
npx tsx scripts/authored-import.ts content/authored/<slug>/batch-01.json
```
```powershell
npx tsx scripts/session-review.ts export <slug> content/authored/<slug>/review/drafts.json
```
```powershell
npx tsx scripts/session-review.ts record content/authored/<slug>/review/review.json
```
```powershell
npx tsx scripts/vendor-cert-publish.ts <slug>
```

- `--dry-run` は機械チェックの結果だけを表示し、DB には書き込まない。
- レビューで NEEDS_REVISION / EXCLUDED になった問題は公開されない。直す場合は元の下書きを論理削除し、新しい `batchLabel` で書き直して取り込む。
- 公開は資格ごとにオーナーの承認後に行う。
- 休眠中（API）: `scripts/authored-review.ts`（API の最終レビュー）、`scripts/vendor-cert-run.ts`（全段 API 生成）。

## 注意

- リポジトリは公開（public）のため、執筆ファイル（`content/authored/`）はコミットしない。問題の正本は DB。

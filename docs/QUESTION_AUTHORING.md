# 問題の執筆と投入（セッション完結方式）

2026-11-29 にオーナーが決定した方式です。問題の執筆もレビューも Claude Code のセッション内で行い、API は使いません（理由は DECISIONS.md）。以前のハイブリッド方式（API の最終レビュー）のスクリプトは休眠扱いで残しています。

## 全体の流れ

| 段 | 担当 | 費用 | 記録 |
|---|---|---|---|
| 1. 執筆 | Claude Code セッション（公式資料を参照） | なし | `content/authored/<slug>/batch-XX.json`（Git 管理外） |
| 2. 形式チェック・下書き投入 | `scripts/authored-import.ts`（既存の検証コード `codeReview`・`validateGeneratedQuestion`・重複検出） | なし | 合格分を DRAFT 登録。不合格は理由つきで表示 |
| 3. レビュー | 執筆とは別のコンテキスト（サブエージェント／別セッション）の**誤り探し専任**レビュー役。`scripts/session-review.ts export` で書き出した下書きと、公式の試験ガイド・採点基準だけを渡す | なし | `scripts/session-review.ts record` で FinalReviewItem（判定・スコア・理由）に記録し、品質スコアに反映 |
| 4. 書き直し | 「正解の誤り」「解説の事実誤認」の問題だけ、元の下書きを論理削除し、新しい batchLabel で書き直して取り込む。再確認は次の資格のレビューに同梱する | なし | — |
| 5. 公開 | `scripts/vendor-cert-publish.ts`（第1期はレビュー合格後に承認なしで実行。2026-11-30 オーナー決定） | なし | 公開監査ログ |

公開条件は従来どおり「最終レビューが ACCEPTED 系、かつ品質スコア87以上」です。レビュー役の判定は ACCEPTED（90〜100）／ACCEPTED_WITH_NOTES（軽微な指摘のみ）／NEEDS_REVISION（87未満）／EXCLUDED。

## レビューの運用（第1期、2026-11-30 オーナー決定）

- レビューは別コンテキストで**1資格1回、全問をまとめて**行う。分割や往復はしない。
- NEEDS_REVISION（修正）にするのは **「正解の誤り」（正解が違う、別の選択肢も正解になりうる）と「解説の事実誤認」だけ**。誤答の弱さ・言い回し・難易度の表示・正解の見抜きやすさなどの軽微な指摘は、理由欄に記録して ACCEPTED_WITH_NOTES（87〜89）で通す。レビュー役への指示にもこの基準を書く。
- 書き直した問題の再確認は、**次の資格のレビューに同梱**する。同梱分は書き出しファイルを分けて渡し、記録は元の資格の slug で行う。最後の資格の書き直し分だけは単独で再確認する。
- 書き直し分の再確認が済むまでは、その資格の分野別目標がそろわず公開できないことがある。目標より数問多く書いておくと、書き直しがあっても公開を待たずに済む。
- 実務メモ（AIF-C01 の作業から）: `session-review.ts record` は1ファイルの件数が多いとトランザクションが5秒で切れるため、12件程度ずつに分けて記録する。`sourceUrl` は AWS などベンダーの公式ドメインだけが通る（modelcontextprotocol.io は不可）。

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
- レビューで NEEDS_REVISION / EXCLUDED になった問題は公開されない。直す場合は元の下書きを論理削除し、新しい `batchLabel` で書き直して取り込む（再確認は次の資格のレビューに同梱）。
- 第1期の資格は、公開条件を満たせば承認を待たずに公開する（2026-11-30 オーナー決定、DECISIONS.md 参照）。費用が発生する操作は従来どおり承認を得る。
- 休眠中（API）: `scripts/authored-review.ts`（API の最終レビュー）、`scripts/vendor-cert-run.ts`（全段 API 生成）。

## 注意

- リポジトリは公開（public）のため、執筆ファイル（`content/authored/`）はコミットしない。問題の正本は DB。

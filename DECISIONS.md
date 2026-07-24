# Architecture Decision Records

## 2026-07-17: Phase 0の依存バージョン

### 背景

設計書はNext.js 15+、React 19+を指定しており、細かなバージョンは固定していない。

### 決定

初期化時点の公式安定版であるNext.js 16、React 19、Tailwind CSS 4、Prisma 7を採用する。

### 理由

公式スキャフォールドの標準構成を利用し、以後の依存関係を`package-lock.json`で固定するため。

### 影響

Prisma 7では接続URLを`prisma.config.ts`に定義する。Next.jsのNode.js要件を開発・デプロイ環境で満たす必要がある。

### 代替案

Next.js 15および旧Prismaへ固定する案は、現時点で必要な互換性要件がないため採用しない。

## 2026-07-17: 環境変数検証の遅延実行

### 背景

Phase 0のビルドにはDBや外部サービスの実接続情報がなく、すべてをモジュール読込時に検証すると静的ビルドが失敗する。

### 決定

`src/lib/env.ts`はスキーマと明示的なparse関数を提供し、各外部サービスの初期化時に検証する。

### 理由

秘密情報なしでPhase 0を検証可能にしつつ、利用時の入力検証を強制できるため。

### 影響

Phase 1以降のDB・認証・AIクライアント初期化では対応するparse関数を必ず呼ぶ。

### 代替案

起動直後に全変数を必須検証する方式は、未使用の任意連携まで必須になるため採用しない。

## 2026-07-17: Phase 1の認証方式

### 決定

Auth.js v5、Prisma Adapter、Google OAuth、データベースセッションを採用する。`ADMIN_EMAILS`に指定したメールアドレスはログイン時およびseed実行時にADMINへ昇格する。

### 理由

設計書が許容する認証方式のうち、メール送信基盤を追加せず社内Googleアカウントで利用できるため。

### Phase 1検証上の扱い

Google OAuthクレデンシャルは後から設定する方針とし、2026-07-17時点では実ログイン確認を明示的にスキップする。DB migration、seed、静的検証およびビルドの成功をもってPhase 1完了とする。

## 2026-07-18: 苦手カテゴリの集計窓

### 決定

苦手カテゴリはAsia/Tokyo基準の直近90日内にある回答を新しい順に並べ、その先頭50回答を集計対象とする。その中でカテゴリ別回答数5件以上、正答率70%未満を抽出し、正答率の低い順に最大3件表示する。

### 理由

「直近50回答または直近90日」を、古い大量回答の影響と短期間の過剰な回答数の両方を抑える上限条件として一貫して適用するため。

## 2026-07-18: AI生成問題の保存構造

### 決定

Questionへ`generationSource`、`generatedAt`、`reviewedAt`、`reviewedById`、`aiModel`、`generationPromptVersion`を追加する。AI生成入口は将来実装時に`generationSource=AI`かつ`status=DRAFT`を強制し、通常の管理編集・レビュー・公開処理を再利用する。

### 理由

AI専用問題モデルを作らず、通常問題と同じ検証・編集・公開フローを利用するため。

## 2026-07-18: 回答履歴がある問題の選択肢編集

### 決定

回答履歴がある問題では選択肢構成と正解の変更を拒否する。回答履歴なし問題では管理画面から2〜8件の選択肢を全件置換できる。

### 理由

AnswerSelectedChoiceがChoice IDを参照しており、既存選択肢の物理削除が過去回答の整合性を壊すため。将来は問題バージョン複製フローへ拡張する。
## 2026-07-18: Phase 7.5 AI問題案生成の境界とレート制限

### 決定

OpenAI Responses APIはサーバーから直接呼び出し、厳格なJSON Schema出力を問題単位でZodと既存業務ルールにより再検証する。保存APIでも同じ検証を再実行し、正常行だけを`generationSource=AI`、`status=DRAFT`で保存する。レート制限は10分5回とし、MVPの単一アプリインスタンスではプロセスメモリを使用する。複数インスタンス運用時は既存のUpstash環境変数を利用する共有ストアへ差し替える。

### 理由

生成と保存の信頼境界を分離し、クライアント改ざんや部分的なAI出力不良があっても公開データへ混入させないため。外部レート制限サービスを必須化せずPhase 7.5を動作可能にしつつ、共有ストアへの移行点を限定するため。
## 2026-07-18: Phase 8 CSV登録方式とAI生成コスト計測

### 決定

CSVはアップロード時と登録直前の両方でサーバー解析・検証する。`VALID_ONLY`は正常行を個別登録し、`ATOMIC`はエラーが1件でもあれば登録せず、正常時は単一DBトランザクションで全件登録する。CSV由来の問題は`generationSource=CSV`とするが、CSV指定の状態を尊重し、レビュー情報は自動設定しない。

AI生成は最大10問を1回のResponses API呼び出しで生成し、共通指示は1回だけ送る。選択肢は4件固定、出力上限は1問あたり約1600トークン（全体上限16000）、タイムアウトは10問を考慮して45秒から90秒へ変更する。費用はOpenAIのusageと環境変数の単価から推定し、単価未設定時は表示しない。
`reasoning`や`verbosity`は環境変数で選択されるモデルごとの対応差を避けるため固定指定せず、短い指示と出力上限で最適化する。

## 2026-07-18: Phase 9 AI補助解説の信頼境界と利用量記録

### 決定

AI補助解説は回答済みの問題だけ利用でき、`Answer.id + Question.id + User.id`をサーバーで再照合する。問題・選択肢・正解・正式解説はDBから取得し、クライアント値を信頼しない。Responses APIのテキストをストリーミングし、出力はraw HTMLを解釈しない共通Markdownコンポーネントで表示する。タイムアウトは60秒、出力上限は1200トークン、レート制限はユーザー単位で10分10回とする。

usageは本文を含めず、ユーザー、回答、モデル、入力・出力・合計・キャッシュ入力・reasoningトークンだけを`AiTutorUsage`へ保存し、集計はADMIN画面だけに表示する。料金単価は既存方針どおりコードへ固定しない。

### 理由

正式解説を変更しない信頼境界、他ユーザー回答の隔離、質問・生成全文を保存しないプライバシー、運用上の利用量監視を同時に満たすため。プロセスメモリのレート制限は単一インスタンスMVP向けであり、複数インスタンス化時は共有ストアへ移行する。

### 理由

部分成功と厳密な一括登録の双方を管理者が選べるようにし、プレビュー内容のクライアント改ざんを保存境界で防ぐため。AI品質に必要な4選択肢と解説を維持しながら、複数問で共通プロンプトを共有し、モデル単価をコードへ固定せず運用変更へ対応するため。

## 2026-07-18: Phase 10 Vercel buildと本番変更の分離

### 決定

VercelはNode.js 22を使用し、`npm run build`で`prisma generate`後にNext.jsをbuildする。migrationとseedはbuildへ含めず、バックアップ確認・担当者承認後に`prisma migrate deploy`と必要な初回seedを明示実行する。DB利用・OpenAI・CSV Route HandlerはNode Runtimeを明示し、`vercel.json`は追加しない。

E2EはPrisma 7生成ClientとPlaywrightのモジュール形式を分離するため、tsxランナーが一時データ作成、Playwright起動、finally cleanupを担当する。Google OAuth同意画面と実OpenAI呼び出しは外部状態・課金を伴うため、既存実確認と本番手動スモークへ分離する。

### 理由

deployごとのmigration競合を防ぎ、DB変更とアプリrollbackの判断点を明確にするため。Vercel標準のNext.js検出で十分なため追加設定ファイルを増やさず、Serverlessで非永続なファイルシステムへ依存しない構成を維持する。

## 2026-07-19: Phase 11の権限階層と初期管理者付与

### 決定

DBの`User.role`と`User.isActive`を常時の認可情報とする。`ADMIN_EMAILS`はGoogle OAuthで初めてUserが作成された時の初期ADMIN付与にだけ使い、既存ユーザーのロール変更、降格、再有効化には使わない。ログイン時は`lastLoginAt`だけを更新する。

EDITORは問題のDRAFT保存とレビュー待ちへの変更まで許可し、PUBLISHED化とARCHIVED化はADMINだけに許可する。既存DB enumの`IN_REVIEW`を画面上の「レビュー待ち（REVIEW_PENDING相当）」として継続利用し、既存データを伴うenum名変更は行わない。

### 理由

環境変数による意図しない権限上書きや無効アカウントの復活を防ぎ、GUI上の監査可能な変更を唯一の通常運用経路にするため。公開権限をADMINへ分離すると、編集者による誤公開を防ぎながら作問とレビュー依頼を委譲できる。既存の`IN_REVIEW`を維持することで、意味を変えずに破壊的migrationを避けられる。

### 保護方式

ユーザー変更はSerializable transaction内で対象versionと有効ADMIN数を確認し、`updateMany`のversion条件で楽観ロックする。自己降格・自己無効化は禁止し、最後の有効ADMINの降格・無効化も拒否する。無効化時は学習データを保持して認証Sessionだけを削除し、各保護画面・Route Handler・Server Action・ServiceはDB上の有効状態とロールを再確認する。

## 2026-07-19: Phase 12の複数資格設定と模試データ分離

### 決定

通常演習の`PracticeSession`は拡張せず、`MockExamSession`、`MockExamSessionQuestion`、`MockExamAnswer`、`MockExamAnswerSelectedChoice`を新設する。試験時間・問題数・合格基準・公式URL・確認日は資格マスタ、カテゴリ比率はカテゴリマスタに保持する。変更され得る値はnullableとし、値が未確認の資格は模試を無効のまま登録する。

模試対象は公開中・未削除・検証済み・`isMockExamEligible`の問題に限定する。カテゴリ比率は最大剰余法で問題数へ割り当て、不足カテゴリ分は同資格内の他の対象問題から重複なく補完する。問題順は開始時にDBへ固定し、選択肢順は既存の管理順を維持する。採点、合否、期限判定はサーバー側だけで行い、提出前DTOには正解と解説を含めない。

### 理由

通常演習の即時採点・一問一答という不変条件を壊さず、模試固有の途中保存、戻る操作、タイマー、自動提出、未回答を独立して扱うため。nullable設定と模試無効を組み合わせることで、不確かな試験情報を推測して公開しない。公式に確認できたカテゴリ構成だけをseedへ追加し、既存資格・問題は更新または削除しない。

## 2026-07-21: Phase 20 Administratorカテゴリ対応と生成予算

### 決定

Phase 20の生成対象はSalesforce Administratorだけとする。既存カテゴリは名称と内容を照合し、`configuration-setup`をConfiguration and Setup、`object-manager`をObject Manager and Lightning App Builder、`sales-marketing`をSales and Marketing Applications、`service-support`をService and Support Applications、`productivity-collaboration`をProductivity and Collaborationへ対応付ける。既存レコードの名称、slug、既存問題の所属は変更しない。Data and Analytics Management、Automation、Agentforceだけを新規カテゴリとして追加する。

100問の生成計画は15/15/10/10/10/17/15/8、難易度は20/60/20とする。生成とAIレビューを別API呼び出しにし、最大24回、承認予算2ドルで停止する。モデル単価環境変数がない場合も予算判定できるよう、承認済み実績に基づく生成1バッチ10セント、レビュー1バッチ5セントを最低予約額として扱い、usageから計算できる費用がこれを上回る場合は高い方を採用する。

### 理由

既存学習データを壊さず公式8領域を扱い、API呼び出しの前後で二重に上限を検査するため。生成途中のJSON、レビュー判定、usage、leaseをバッチDBへ保存し、停止やRate Limit後も完了済み単位を再課金せず再開できるようにする。

## 2026-07-24: Phase 21 模試初期値と演習件数の完全性

### 決定

Administrator資格だけに60問・105分・合格基準65%・模試有効の初期値を設定する。App BuilderとPlatform Developer Iのnullable設定は変更しない。模試対象条件（PUBLISHED・未削除・検証済み・模試対象フラグ）は緩和しない。

通常演習は、指定件数より候補が少ない場合に部分セッションを作成せず、要求件数と利用可能件数を返す。20・30・50問の選択は、十分な公開問題がある場合に指定どおり作成する。

AI生成は選択肢の意味、具体性、長さを揃える指示を追加し、コード検証とAIレビューの両方で同一・意味的重複・長さ偏りを拒否する。

### 理由

10件しかない公開問題から20問指定時に10問セッションを作る挙動は、利用者の選択と保存内容が一致しないため。問題不足を明示することで、件数の完全性を保証する。模試条件を緩和して未レビューDRAFTを出題すると、Phase20の公開前レビュー原則と矛盾するため、60件の適格問題が揃うまでは開始不可を維持する。

## 2026-07-24: Phase 22の二段階レビューと限定公開

### 決定

AI品質判定と管理者レビューを分離し、管理者判定はPENDING、ACCEPTED、NEEDS_REVISION、ON_HOLD、EXCLUDEDでQuestionに保存する。採用判定だけでは公開せず、候補チェック、確認画面、明示Question IDとversionを含む確定操作の順で公開する。

公開ServiceはAdministrator資格、Phase20生成バッチ、DRAFT、AIレビュー合格、手動ACCEPTED、未削除、候補allowlist、version一致をすべて再検証する。成功時だけSerializable transaction内でPUBLISHED、verifiedAt、reviewedAt、reviewedById、isMockExamEligibleを更新し、問題単位の監査ログを作成する。

### 理由

AIスコアだけによる一括公開、別資格や未選定IDの混入、確認画面表示後の競合更新を防ぐため。レビュー判定履歴と公開監査をユーザーロール監査から分離し、問題本文・選択肢を変更せず公開判断だけを追跡可能にする。

## 2026-07-24: Phase 22.5 latest-exam quality gate

### Decision

The publication allowlist is reviewed against the Salesforce Certified Platform
Administrator blueprint effective December 15, 2025 and current in 2026. The
official section weights are 15/15/10/10/10/17/15/8 for Configuration and
Setup, Object Manager and Lightning App Builder, Sales and Marketing
Applications, Service and Support Applications, Productivity and
Collaboration, Data and Analytics Management, Automation, and Agentforce.
Salesforce Exam Guide, Trailhead, Help, and GA documentation take precedence
over generated explanations.

Questions that depend on uncertain UI wording, retired automation, unsupported
schedule frequency, or an ambiguous feature prerequisite are not publishable.
In particular, a schedule-triggered flow supports once, daily, or weekly
frequency; a question requiring native monthly/first-business-day scheduling is
classified NEEDS_REVISION. Current Flow terminology uses scheduled paths.

### References

- https://admin.salesforce.com/blog/2026/what-the-salesforce-certified-platform-administrator-exam-update-means-for-admins
- https://help.salesforce.com/s/articleView?id=005298966&type=1&language=en_US
- https://help.salesforce.com/articleView?id=flow_concepts_trigger_schedule.htm&type=5
- https://help.salesforce.com/s/articleView?id=flow_concepts_trigger_scheduled_path.htm&type=5

### Result before DB approval

The explicit 97-question partition is 60 ACCEPTED, 6 NEEDS_REVISION, 27
ON_HOLD, and 4 EXCLUDED. After explicit user approval, the Phase22 migration
and all decisions were applied atomically on 2026-07-24. Only the fixed 60-ID
allowlist was published and enabled for mock exams. Revalidate the allowlist
whenever Salesforce publishes a new Platform Administrator exam blueprint,
changes section weights, retires or materially changes a tested feature, or
releases documentation that conflicts with an explanation.

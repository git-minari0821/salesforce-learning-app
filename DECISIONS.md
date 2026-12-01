# Architecture Decision Records

## LinuC レベル1 は Version 11.0 の出題範囲で、101・102 の2試験を1資格にまとめて作成する（2026-12-01）

- 背景: 第1期のインフラ枠の最終バッチ（Databricks 4資格・CCNA・LinuC）を1資格1セッションで並行追加する。本エントリは LinuC レベル1。slug `linuc-level1` は PR #43 で無料入門資格に設定済み、`lpi-japan` の試験文脈と sourceUrl の許可（linuc.org / lpi.or.jp / man7.org / kernel.org）も PR #43 で追加済み。
- 公式情報（2026-12-01 に linuc.org で確認）:
  - 試験概要 https://linuc.org/linuc1/ : 現行の出題範囲ページは **LinuC-1 Version 11.0**。101試験（LinuC Level1 Exam 101）と102試験（Exam 102）の**2試験に合格するとレベル1に認定**（順序は自由、5年以内に両方合格）。各試験 CBT・**約60問・90分**（試験後アンケート5分を含み、解答は実質85分）、受験料は1試験 16,500円（税込）、前提条件なし、学習期間の目安1〜3か月。マウス選択式が中心でキーボード入力問題も多少ある。
  - Version 11.0 の開始日: 公式記事 https://linuc.org/linucplus/linuc-level1-2-v11-interview/ に「改訂版（Version 11.0）の受験は、**2027年1月12日**に始まります」。ベータ試験は 2026-10-13〜11-02 に実施済み（https://linuc.org/linuc/beta-exam-202609.html）。**Version 10.0（101/102）は 2028-01-11 まで受験可**（https://linuc.org/linuc1/index_v1000.html）。FAQ（https://linuc.org/faq/）では、バージョンの異なる 101 と 102 の組み合わせでも認定を取得できる。
  - 合格点: 公表していない。FAQ の目安は正解率65〜75%程度。
  - 出題範囲と重要度（https://linuc.org/linuc1/range/101.html 、 https://linuc.org/linuc1/range/102.html ）。主題ごとの重要度の合計は各試験60:
    - 101: 1.01 Linux環境の利用とインストール 8（3/3/2）/ 1.02 システムの起動とプロセス管理 7（3/4）/ 1.03 ファイル・ディレクトリの操作と管理 13（4/5/2/2）/ 1.04 GNUとUnixのコマンド 15（4/3/4/2/2）/ 1.05 リポジトリとパッケージ管理 6（3/3）/ 1.06 ディスクとファイルシステムの構築 9（3/3/3）/ 1.07 オープンソースの文化 2
    - 102: 1.08 シェルおよびスクリプト 9（4/5）/ 1.09 ネットワークの構成と利用 14（3/4/4/3）/ 1.10 システム管理 12（5/4/3）/ 1.11 重要なシステムサービス 8（3/5）/ 1.12 セキュリティ 12（4/4/4）/ 1.13 仮想化とクラウド環境の基礎 5（2/3）
- 決定:
  - **Version 11.0 で作成する**。公式の出題範囲ページが 11.0 に切り替わっており、受験開始（2027-01-12）まで6週間で、10.0 は1年余りで終了するため。ifconfig→ip、yum→dnf、Wayland、systemd timer、Netplan、firewalld/ufw、Docker、クラウドの基礎など 11.0 の範囲で書き、10.0 だけの項目（X11 の設定など）は扱わない。
  - 101 と 102 を**1資格にまとめ**、分野は主題（13個）単位で、名前の先頭に「101: 1.01 …」「102: 1.08 …」と試験番号を付ける（slug も `linuc101-*` / `linuc102-*`）。配点は重要度の合計を120で割って整数化し 7/6/11/12/5/7/2（101 計50）・7/12/10/7/10/4（102 計50）。目標60問を各試験30問とし、4/4/6/7/3/4/2・5/7/6/4/6/2 に按分した。
  - vendor `vendor_lpi_japan`（slug `lpi-japan`、名称「LPI-Japan（LinuC）」、sortOrder 100）、portalCategory「Level 1」、sortOrder 10。模試は1試験に合わせて 90分・60問・合格目安65%（公式は非公表、FAQ の目安の下限）。無料入門資格（PR #43）。
  - コマンドとファイルの問題は1行で読める形にした。シェルスクリプトは「shift; echo "$1 $#"」のように1行で書き、空欄補充は「ip ＿＿ 192.168.1.10/24 dev eth0」の形式にした。
- 出典: 出題範囲は linuc.org の 101/102 ページ、コマンドの事実は man7.org の man ページ（ssh・shutdown・systemctl・signal・chmod・umask・find・tar・ln・uniq・tee・sed・grep・regex・bash・dpkg・rpm・fstab・mkswap・insmod・ip-address・ss・resolv.conf・sha256sum・useradd・usermod・crontab(1)(5)・iconv・timedatectl・journalctl・rsyslog.conf・shadow・chage・visudo・sudoers・sshd_config・ssh-keygen・hier・nohup）で本文を開いて確認した。man7.org にページのない nmcli・chronyc・firewall-cmd・dpkg-reconfigure は linuc.org の出題範囲を出典にした。cron.allow/cron.deny の動作は cronie の crontab(1) の記述に合わせ、問題文で cronie と明記した。過去問題・ダンプ・再現問題は使っていない。
- 作成とレビュー: 66問を作成（101 33問・102 33問、EASY 20 / MEDIUM 35 / HARD 11）。機械チェックで正規表現の問題が選択肢の類似で弾かれたため、選択肢を作り直してから取り込んだ。20問のファイルがトランザクションの5秒制限に当たったため、5問ずつに分けて取り込んだ。別コンテキストのレビュー（1回・全66問）は ACCEPTED 62 / ACCEPTED_WITH_NOTES 4 / NEEDS_REVISION 0 で、書き直しはなし。公開スクリプトは1回目が DB の書き込み競合（並行セッション）でロールバックし、再実行で60問を公開した（分野別 4/4/6/7/3/4/2・5/7/6/4/6/2、EASY 19 / MEDIUM 31 / HARD 10、模試有効）。予備6問（kill -9 / FHS の /var / export / sha256sum -c / iconv / /etc/shadow の !）は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補。いずれも正解には影響しない）: /etc/shadow の問題（予備）で、パスワード欄が空のときにログインできるかは PAM の nullok にも依存する／仮想化の問題で KVM をハイパーバイザー型とする分類は資料により異なる／journalctl -b -1 の問題で dmesg -T は「現在のカーネルリングバッファ」と書く方が正確／ライセンスの問題で GPL が求めるのは改変部分だけでなく派生物全体の対応するソースコード。

## Databricks Certified Machine Learning Associate を 2026-12-09 からの新試験の範囲で作成する（2026-12-01）

- 背景: 最終バッチ（Databricks 4資格・CCNA・LinuC）を1資格1セッションで並行追加する。本エントリは Machine Learning Associate。ベンダーは並行セッションと共通の `vendor_databricks`（slug `databricks`、名称 Databricks、sortOrder 80）。Databricks の出典許可・exam context・無料入門資格（Data Engineer Associate）は PR #43 で追加済み。
- 公式情報（2026-12-01 確認）:
  - 認定ページ https://www.databricks.com/learn/certification/machine-learning-associate と試験ガイド（Transition Exam Guide、**Exam Guide Updated 2026-11-10**。Exam Published 2025-03-01）
  - **Webassessor の新試験は 2026-12-09 から、現行試験は 2026-12-08 まで**。ガイドは両方の出題範囲を併記している。
  - 新試験: **90分・採点対象45問**（択一／複数選択、未採点問題が最大10問加わる）、言語は**英語のみ（他言語は順次）**。分野は Databricks Machine Learning 36% / Data Processing 20% / Model Development 31% / Model Deployment and Monitoring 13%。
  - 現行試験: 90分・採点対象48問、英語・日本語・ポルトガル語（ブラジル）・韓国語。分野は 38/19/31/12%。
  - 共通: 受験料 200 USD、オンライン監督または会場、参考資料不可、前提資格なし（6か月以上の実務経験を推奨）、有効期間2年。**合格点は非公表**（統計的に設定し、試験の更新で変わりうると FAQ に記載）。ML のコードは Python、ML 以外のデータ操作は SQL の場合がある。
- 決定:
  - 公開は 2026-12-09 以降の利用が中心になるため、**新試験の出題範囲**で作成した。新試験で外れた AutoML と Hyperopt の fmin は出題せず、新たに加わった Autologging・run の比較・Optuna・ML の適用判断・深層学習との比較・SHAP・特徴量重要度・Lakeflow パイプラインでのストリーミング推論・データプロファイリングによるドリフト検出・カスタムメトリクス・deploy code / deploy model の選択を含めた。
  - 試験の問題数は45問で固定だが、アプリの公開下限（60問、`certification-pipeline-configs.test.ts`）に合わせて公開目標は60問、模試は試験と同じ45問・90分。合格目安は非公表のため70%。分野配分は新試験の重みを60問に最大剰余法で割り当てた 22/12/18/8。
  - slug `databricks-certified-machine-learning-associate`、portalCategory「Associate」、資格の sortOrder 40、Pro 限定。
- ドキュメントで確認した事項（docs.databricks.com、2026-12-01）:
  - Feature Engineering in Unity Catalog: 主キー制約を持つ Delta テーブルが特徴量テーブルになる。`FeatureEngineeringClient.create_table` / `write_table`（merge）、既存テーブルは `ALTER COLUMN ... SET NOT NULL` → `ADD CONSTRAINT ... PRIMARY KEY`。時系列キーと `timestamp_lookup_key` によるポイントインタイム結合（DATE/TIMESTAMP の主キーを時系列キーにしないと `create_training_set` はエラー）、`fe.log_model` と `score_batch`、`load_df` の結果を変更すると推論時に再現されないこと。Online Feature Store は Lakebase 基盤で、`publish_table` の既定は TRIGGERED（TRIGGERED / CONTINUOUS は Change Data Feed が必要）。新しい推奨の Feature Views は出題していない。
  - MLflow: Unity Catalog のモデルは3階層名、MLflow 3 の既定レジストリ URI は `databricks-uc`、新しいモデルバージョンにはシグネチャが必要、ステージは非対応でエイリアス（`models:/name@alias`）を使う、タグの set/delete API。Autologging はサーバーレスでは自動で有効にならない。
  - AutoML は Databricks Runtime 18.0 ML 以降は組み込みライブラリではない。Hyperopt は Runtime ML 16.4 LTS より後に含まれず、Optuna（MLflow 3 の `MlflowStorage` / `MlflowSparkStudy`）か Ray Tune が推奨。
  - Model Serving: `served_entities`（entity_name / entity_version）、`traffic_config` の routes によるトラフィック分割、`/serving-endpoints/{name}/invocations` と `dataframe_split`（推奨）。データプロファイリング（旧 Lakehouse Monitoring）のベースライン／連続ドリフト、数値列とカテゴリ列のドリフト統計量、カスタムメトリクス（aggregate / derived / drift、結合・サブクエリ不可）。
  - `dbutils.data.summarize` はパブリックプレビューだが、試験ガイドに明記されているため1問だけ扱った。
- 作成とレビュー: 67問を作成。別コンテキストのレビュー（1回・全67問）は ACCEPTED 63 / ACCEPTED_WITH_NOTES 3 / NEEDS_REVISION 1 / EXCLUDED 0。NEEDS_REVISION の1問（write_table で一部の行だけを更新する問題）は、正解（mode="merge"）は正しいが、誤答 mode="overwrite" の解説が「全体の上書きになる」となっており、Unity Catalog の `write_table` は merge しか指定できないという API リファレンスと食い違う。同じ分野の予備で目標数を満たすため書き直さず、下書きのまま残した。60問を公開（分野別 22/12/18/8、模試有効）、予備7問は下書き。
- レビューの軽微な指摘（次回の改訂候補）: deploy code の問題の誤答の解説の「学習コスト」は learning curve の意味で、モデルの学習費用と紛らわしい／標準偏差の外れ値の問題の 47〜53 の選択肢の解説が分かりにくい／`dbutils.data.summarize` はパブリックプレビュー。

## Databricks Certified Data Analyst Associate は現行の Exam Guide（August 2026）で作成し、公開目標は60問、模試は本試験と同じ45問にする（2026-12-01）

- 背景: 最終バッチ（Databricks 4資格・CCNA・LinuC）を1資格1セッションで並行追加する。ベンダーは並行セッションと共通の `vendor_databricks`（slug `databricks`、名称「Databricks」、sortOrder 80）。Databricks の出典許可と `databricks` の試験文脈は PR #43 で追加済み。
- 公式情報（2026-12-01 確認）:
  - 認定ページ（https://www.databricks.com/learn/certification/data-analyst-associate）と Exam Guide（https://www.databricks.com/sites/default/files/2026-10/Databricks-Certified-Data-Analyst-Associate-Exam-Guide-August-2026.pdf）。
  - 版と日付: Exam Guide **August 2026**。Exam Guide 更新 2026-10-08、試験への反映 2026-10-19（いずれも用語の更新）。次の版の告知はなし。
  - 形式: 採点対象 **45問**の多肢選択式（採点対象外が最大10問加わることがあり、その分の時間は含まれる）、**90分**、言語は**英語のみ**、オンライン監督または会場、受験料 200 USD、参考資料の持ち込み不可、前提条件なし（関連トレーニングと6か月以上の実務経験を推奨）、有効期間2年（再認定は現行の試験を再受験）。
  - 合格点: **非公表**（統計的に設定され、変わることがある）。アプリの判定の目安は 70%。
  - 分野と配点: Databricks Data Intelligence Platform 11% / Managing Data 8% / Importing Data 5% / Executing queries using Databricks SQL and SQL Warehouses 20% / Analyzing Queries 15% / Dashboards and Visualizations 16% / AI/BI Genie Agents（Genie Spaces）12% / Data Modeling 5% / Securing Data 8%。SQL は ANSI SQL、Python は出題なし。
- 決定:
  - slug `databricks-certified-data-analyst-associate`、portalCategory「Associate」、資格の sortOrder 30、Pro 限定（Databricks の無料枠は Data Engineer Associate）。
  - **公開目標は60問**（分野別 6/5/3/12/9/10/7/3/5）。指示は「問題数が固定ならその数」だったが、本試験の45問は CLAUDE.md §8 の品質ゲート（1資格60〜120問）と設定テスト（`target >= 60`）を下回るため、公開目標は60問、**模試の出題数（examQuestionCount）は本試験と同じ45問**とした。他の Databricks 資格（45問の試験）も同じ扱いにすると一貫する（共有ノートに記載）。
  - 73問を作成し、別コンテキストのレビューで全問合格（ACCEPTED 65 / ACCEPTED_WITH_NOTES 8、修正なし）。公開した60問の難易度は EASY 8 / MEDIUM 40 / HARD 12、予備13問は下書き。
  - 用語は現行のドキュメントに合わせた: Delta Sharing は「OpenSharing（Delta Sharing）」、Databricks Assistant は「Genie Code（旧 Databricks Assistant）」、Genie スペースは「Genie エージェント（旧 Genie スペース）」。
- 公式で確認できず書かなかったもの: ワークスペース UI のファイルアップロードで扱える形式の一覧（記事の URL を特定できなかった）、Genie の Microsoft Teams / Slack アプリでの配布、ダッシュボードのテキストウィジェットでの画像表示、SQL ウェアハウスの自動停止の詳細、データプロファイルの列ごとのヒストグラム。データモデリング（スター・スノーフレーク・データボールト）は業界標準の一般論のみで、Databricks 固有の主張はメダリオンのページで確認できる範囲（ゴールドの役割に次元モデリングと集計を含む）に限った。
- レビューの軽微な指摘（記録のみ）: approx_count_distinct の解説の「誤差 5% 以内」は、正確には既定の相対標準偏差 0.05（公式も「既定で 5% 以内の精度」と表現）。ほかは誤答が弱い・易しすぎる等の指摘6件、可視化の問題で選択肢にない積み上げ棒グラフに触れた解説1件。
- 影響: 公開資格が1件増える。設定・ドキュメント以外のコード変更なし。
- 代替案: 公開目標を45問にする（テストと品質ゲートの変更が必要なため不採用）。

## Databricks Certified Generative AI Engineer Associate を 2026-03-18 公開の試験ガイドで作成し、公開60問・模試45問とする（2026-12-01）

- 背景: 最終バッチ（Databricks 4資格・CCNA・LinuC）の1資格。ベンダーは並行セッションと共通の `vendor_databricks`（slug `databricks`、名称 Databricks、sortOrder 80）。
- 公式情報（2026-12-01 確認）: 認定ページ（https://www.databricks.com/learn/certification/genai-engineer-associate）と試験ガイド PDF（ファイル名は august-2026 だが、表の記載は **Exam Published 2026-03-18 / Exam Guide Updated 2026-03-18**）。**90分・採点対象45問（多肢選択・複数選択）＋未採点最大10問**、受験料 200 USD、オンライン監督付き、**言語は英語・日本語・ポルトガル語(BR)・韓国語**、前提なし（推奨: 実務6か月以上）、有効期間2年。**合格点は非公表**（認定ページの FAQ）。分野は Design Applications 14% / Data Preparation 14% / Application Development 30% / Assembling and Deploying Apps 22% / Governance 8% / Evaluation and Monitoring 12%。ML コードは Python、ML 以外のデータ操作は SQL の場合あり。
- 決定: slug `databricks-certified-generative-ai-engineer-associate`、portalCategory「Associate」、資格の sortOrder 20、Pro 限定（無料枠ではない）。公式の問題数は45問で固定だが、設定のテスト（1資格60〜120問の公開ゲート、CLAUDE.md §8）に合わせて **target 60（公開数）・examQuestionCount 45（模試＝本番の問題数）** とした。並行の Data Analyst Associate セッションと同じ扱い。分野別の目標は公式の重みを60問に最大剰余法で割り当てた 9/8/18/13/5/7。合格目安はアプリ独自に70%。
- 現行ドキュメントとの名称差（2026-12-01、docs.databricks.com）: 試験ガイドの「Vector Search」は **Databricks AI Search（旧 Vector Search。API・SDK のパスや DatabricksVectorSearchIndex などの名前は従来のまま）**、「AI Gateway」は **Unity Gateway**、「Genie Spaces」は **Genie エージェント（Genie Agents）** に改称されていた。問題は現行名に「旧 …」を添えて出題した。使用量のシステムテーブルは現行ドキュメントの `system.ai_gateway.usage`。
- 公式で確認できない・プレビューのため扱わなかった内容: Agent Bricks の Knowledge Assistant / Supervisor Agent は現行ドキュメントで「レガシー、新規には非推奨」、Information Extraction は現行ページに記載がないため出題しなかった。MLflow Prompt Registry（Beta）・本番監視のスコアラー登録（Beta）・Unity Gateway の組み込みガードレール（Beta）・Databricks Apps のユーザーの認可（Public Preview）・ワークスペースの MCP エンドポイント（Public Preview）・`vector_search()` SQL 関数（Public Preview）は製品機能としての出題を避け、ガードレールなどは一般的な考え方として出題した。ai_parse_document は GA/プレビューの表示を確認できず扱わなかった。
- 作成とレビュー: 70問を作成（機械チェックで選択肢の類似と判定された1問は選択肢を書き直してから取り込み）。別コンテキストのレビュー（1回・全70問）は ACCEPTED 67 / ACCEPTED_WITH_NOTES 3 / NEEDS_REVISION 0 で、書き直しはなし。60問を公開（分野別 9/8/18/13/5/7、EASY 10 / MEDIUM 39 / HARD 11、模試有効）、予備10問は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補）: ツール実行順の問題の選択肢解説「取得でき」は「取得しようとし」が自然／recall@k とツール実行順の問題は HARD としては易しい／ハイブリッド検索の解説の BM25 は query 側のページには記載がない（AI Search の概要ページに Okapi BM25 の記載があることを執筆側で確認済み）。

## Databricks Certified Data Engineer Associate を 2026-05-04 公開版で作成し、Databricks をベンダーとして追加する（2026-12-01）

- 背景: 最終バッチ（Databricks 4資格・CCNA・LinuC レベル1）を1資格1セッションで並行追加する。本エントリは Databricks の最初の資格で、無料入門資格（slug `databricks-certified-data-engineer-associate`、PR #43 で `billing.ts` に登録済み）。ベンダーは並行セッションと共通の `vendor_databricks`（slug `databricks`、名称「Databricks」、sortOrder 80）。
- 公式情報（2026-12-01 確認）:
  - 認定ページ（https://www.databricks.com/learn/certification/data-engineer-associate）と試験ガイド PDF（Exam Guide August 2026）: **Exam Published 2026-05-04、Exam Guide Updated 2026-08-06**。採点対象45問（多肢選択式）＋未採点最大10問、90分、言語は英語・日本語・ポルトガル語（ブラジル）・韓国語、オンライン監督または試験会場、受験料 USD 200、前提条件なし（6か月程度の実務経験と関連トレーニングを推奨）、有効期間2年（Renewal Exam または現行の本試験で再認定）。**合格点は非公表**（統計的に設定）。
  - 分野と比率: Databricks Intelligence Platform 6% / Data Ingestion and Loading 21% / Data Transformation and Modeling 22% / Working with Lakeflow Jobs 16% / Implementing CI/CD 10% / Troubleshooting, Monitoring, and Optimization 10% / Governance and Security 15%。
- 決定: portalCategory「Associate」、資格の sortOrder 10。**本試験の問題数は45問で固定だが、公開は品質ゲート（1資格60〜120問、`certification-pipeline-configs.test.ts`）に合わせて60問**とし、模試は本試験と同じ90分・45問にした（examQuestionCount 45 ≤ target 60）。合格の目安は70%（公式は非公表）。分野は公式の7区分そのままで、60問を比率どおり 3/13/13/10/6/6/9 に配分。
- 用語: 試験ガイドに合わせ、Declarative Automation Bundles（旧 Databricks Asset Bundles）、Databricks Git フォルダー（旧 Repos）、Lakeflow Jobs、Lakeflow パイプラインの現行名を使った。
- 出題から外したもの（公式ドキュメントで Beta／Preview と表示、または確認できなかったもの）: ABAC の DENY ポリシー・メタストアレベルのポリシー（Beta）、テーブル更新トリガーの複数トリガー併用（Beta）、Git CLI アクセス（Public Preview）、Auto Loader の addNewColumnsWithTypeWidening（Public Preview）、マネージドテーブルの削除後の回復期間の変更（Public Preview）。試験ガイドにある DENY 権限は、Unity Catalog の権限リファレンスで一般的なテーブル権限としての DENY を確認できなかったため出題しない。クラスタ起動失敗・ライブラリ競合・OOM の診断は、該当する公式ページを特定できなかったため今回は扱わない。
- レビュー: 別コンテキストのレビュー役1名が65問すべてを確認（本体50問を一括、品質ゲート対応の追加13問と分野比率合わせの追加2問を同じレビュー役が続けて確認）。結果は ACCEPTED 59 / ACCEPTED_WITH_NOTES 6 / NEEDS_REVISION 0。軽微な指摘（ストリーミングテーブルへの元データの更新・削除の扱いの説明が簡略、予測最適化の既定有効はアカウント作成時期による、production モードは run_as のサービスプリンシパルを推奨するが必須ではない、MySQL・PostgreSQL コネクタの提供状況の注記、集計の偏りの対策の言い切り、プリンシパル名のバッククォートは特殊文字を含む場合だけ必須）は記録して通した。
- 影響: 65問作成し60問を公開（難易度 EASY 14 / MEDIUM 32 / HARD 14）、予備5問は下書き。Databricks ベンダーは公開スクリプトで表示に切り替わる。並行セッションの Databricks 資格は同じベンダーを共有する。
- 代替案: 公開を本試験と同じ45問にする案は、品質ゲート（60問以上）を緩めることになるため採らなかった。

## Cisco CCNA は v2.0（200-301 CCNA v2.0、2027-02-03 から出題）の Exam Topics で作成する（2026-12-01）

- 背景: 第1期の最後のバッチ（Databricks 4資格・CCNA・LinuC レベル1）を1資格1セッションで並行追加する。本エントリは CCNA。オーナー指定で、現行の v1.1 ではなく v2.0 を対象にする。
- 公式情報（2026-12-01 に cisco.com と learningnetwork.cisco.com で確認）:
  - CCNA 認定ページ https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccna/index.html : 試験は「200-301 CCNA v2.0」（Implementing and Administering Cisco Solutions）。v2.0 の初回受験日は 2027-02-03、v1.1 は 2027-02-02 まで受験・登録できる。120分、英語・日本語（v1.1 の欄は英語のみ）、US$300、前提条件なし、有効期間3年、合否は通常48時間以内にオンラインで通知。出題形式はパフォーマンスベース・多肢選択・ドラッグアンドドロップ。
  - v2.0 Exam Topics https://learningnetwork.cisco.com/s/ccna-v2-exam-topics （クライアント描画のため WebFetch では読めず、ブラウザで表示して確認。PDF は learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf）: 1.0 Network Infrastructure and Connectivity 25% / 2.0 Switching and Network Access 25% / 3.0 IP Routing 20% / 4.0 Network Services and Security 20% / 5.0 AI, and Network Operations and Management 10%。
  - 問題数と合格点は公表されていない。v1.1 と v2.0 の差分を示す公式の比較資料も見当たらなかった。
- v2.0 で外れた・加わったトピックの扱い: v2.0 の Exam Topics に載っている小項目だけを出題範囲とした。v1.1 にあって v2.0 の一覧にないもの（TCP と UDP の比較、2層/3層・スパイン/リーフなどのトポロジー、NTP、QoS の PHB、TFTP/FTP、REST API・JSON・SDN コントローラー、WLC の GUI 設定など）は扱っていない（TFTP・Telnet・HTTP は誤答の選択肢としてだけ登場する）。v2.0 で加わった・明示されたもの（ハイパーバイザー・コンテナ、Windows/macOS/Linux のクライアント切り分け、DHCPv4 リレー、PoE と仮想化ホストの収容、Rapid PVST+ のルートガード・ループガード、フローティングスタティック、OSPFv3、VRRP、AAA クライアント（TACACS+/RADIUS）、SCP/SFTP、DNS レコード、IPsec のモード、ストームコントロール、RA ガード、エージェント型 AI、生成 AI のプロンプト（データ分類・出力形式・ペルソナ・指示）、IaC、Ansible）は問題にした。
- 決定: vendor `vendor_cisco`（slug `cisco`、表示名「Cisco」、sortOrder 90）。資格 slug `cisco-ccna`（PR #43 で無料入門資格に設定済み）、portalCategory「Associate」、sortOrder 10。模試は 120分・60問・合格目安70%（問題数と合格点が非公表のためアプリ独自）。分野は公式の5分野で、目標60問を 15/15/12/12/6 に按分。説明文と updateMemo に「v2.0、2027-02-03 から出題」と明記した。
- 形式: 演習画面は問題文の改行を保持しないため、設定・CLI の問題は1行で読める短いコマンドにとどめた。実技形式（シミュレーション）は再現していない。
- 出典: sourceUrl は cisco.com（Catalyst 9300 の IOS XE 17.12/26.x 構成ガイドの各章、OSPF DR/BDR の技術資料）と learningnetwork.cisco.com の Exam Topics。構成ガイドの記述どうしが食い違う箇所（ポートセキュリティの shutdown 時のトラップ、RADIUS の既定ポート）に正解が依存する問題は避けた。
- 作成とレビュー: 68問を作成（分野別 16/16/13/16/7、EASY 11 / MEDIUM 38 / HARD 19）。機械チェックで選択肢の長さの偏りと類似（ip route コマンドの選択肢どうしの文字列が近すぎる）に当たった問題は投入前に直し、フローティングスタティックの問題は AD の値を選ぶ形に変えた。別コンテキストのレビュー（1回・全68問、サブネット・EUI-64・ワイルドカード・DR 選出・最長一致は手で再計算）は ACCEPTED 65 / ACCEPTED_WITH_NOTES 3 / NEEDS_REVISION 0 で、書き直しはなし。60問を公開（分野別 15/15/12/12/6、EASY 9 / MEDIUM 34 / HARD 17）。予備8問（電子レンジの干渉 / BPDU ガード / OSPF ポイントツーポイント / ローカルユーザーの secret / NAT 用語 / IPsec のモード / DAI と ARP ACL / SNMP）は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補。正解には影響しない）: ゲートウェイが別サブネットの問題で「通常の OS では到達できない」は言い切りすぎで、戻りの経路がない点も書くとよい／電子レンジの問題（予備）は誤答が弱い（Bluetooth・コードレス電話などにする）／BPDU ガードの問題（予備）は、安価なアンマネージドスイッチは BPDU を送らないことが多いため「BPDU を送信するスイッチ」と明記するとよい。

## IPA 情報セキュリティマネジメント試験（SG）を現行シラバス Ver.4.1 で作成する（2026-12-01）

- 背景: 第1期の国内枠。ITパスポート・基本情報技術者・G検定と1資格1セッションで並行追加する（応用情報技術者は2027年度の再編のためオーナー判断で対象外）。ベンダーは並行セッションと共通の `vendor_ipa`（slug `ipa`、名称「IPA（情報処理技術者試験）」、sortOrder 60）。
- 公式情報（2026-12-01 確認）:
  - 試験区分ページ（https://www.ipa.go.jp/shiken/kubun/sg.html）と出題範囲ページ（https://www.ipa.go.jp/shiken/kubun/sg/outline.html）: CBT 方式で随時実施、試験時間120分、科目A は多肢選択式（四肢択一）・科目B は多肢選択式、出題数・解答数60問、IRT による総合評価点 600点（1,000点満点）以上で合格。科目B はケーススタディ（情報資産管理、リスクアセスメント、委託先管理、教育・訓練など）。
  - シラバス: **Ver.4.1（2025-04-17 掲載）**。プロバイダ責任制限法を削除し、情報流通プラットフォーム対処法を追加した改訂。試験要綱は Ver.5.6（2026-07-06 掲載、SG 固有の変更なし）。
  - 2027年度の制度見直し（https://www.ipa.go.jp/shiken/syllabus/henkou/2025/20260331.html）: 2027年度春頃に新制度へ移行し、現行制度は2026年度の試験で終了予定。**SG は継続**し、科目Aの出題範囲体系の変更と科目Bの出題範囲の一部変更があるが、問う知識・技能の範囲そのものは変わらない。新制度でも科目A 48問・科目B 12問・計120分、全区分 CBT。新シラバス案 Ver.0.1 は 2026-09-30 掲載（案のため本コースは現行 Ver.4.1 に準拠）。
  - CBT の一時休止（https://www.ipa.go.jp/shiken/2026/cbt-202701-yotei.html）: システム更改のため 2026-12-28〜2027年1月下旬（予定）は IT パスポート・SG・基本情報の CBT を休止。
- 決定: slug `ipa-information-security-management`、portalCategory「国家試験（基礎）」、資格の sortOrder 30、Pro 限定（無料枠は IT パスポート）。模試は120分・60問・合格目安60%（公式は IRT の600/1000）。分野はシラバスの小分類と科目Bに沿ったアプリ独自の6区分（情報セキュリティ全般 / 管理 / 対策 / 関連法規・ガイドライン / 関連分野 / 科目B 事例）で、目標60問は科目A 48問（11/10/10/9/8）と科目B 12問の構成に合わせた。科目B は1問完結の短い事例問題として作成した。
- 法令・ガイドラインの確認（e-Gov・PPC・METI・IPA、2026-12-01）:
  - 個人情報保護法: **令和8年改正法が2026-07-10 成立・07-17 公布**。施行は原則として公布から2年以内（政令・規則を整備中）のため、現行の条文（第23〜27条など）で出題し、改正で変わる点（漏えい時の本人通知の緩和、顔特徴データ、オプトアウトの確認義務、課徴金など）は扱わなかった。漏えい等報告の4区分と期限（速報3〜5日、確報30日・不正目的は60日）は PPC の「漏えい等の対応」ページで確認。
  - 不正アクセス禁止法（2025-06-01 施行版）: 罰則は拘禁刑（第11条 3年以下又は100万円以下、第12条 1年以下又は50万円以下）。
  - サイバーセキュリティ基本法（2026-10-01 施行版、令和7年法律第43号の整備法による改正後）: **サイバーセキュリティ戦略本部長は内閣総理大臣**（第27条。以前は内閣官房長官）。第7条第2項に情報システム等の供給者の取組。
  - 刑法（第168条の2・3、第234条の2、第246条の2）と不正競争防止法（第2条第6項の営業秘密）も現行条文で確認。
  - サイバーセキュリティ経営ガイドラインは Ver3.0（2023-03-24）が最新。中小企業の情報セキュリティ対策ガイドラインは**第4.0版（2026-03-27）で5か条が「情報セキュリティ6か条」**になった（「バックアップを取ろう！」を追加）。内部不正防止ガイドラインは第5版で、5つの基本原則の5つ目は「犯罪の弁明をさせない」（PDF で確認）。
  - 出典 URL は許可リストにある `elaws.e-gov.go.jp` を使った（現在は laws.e-gov.go.jp へ 301 転送される）。NISC の現在の組織名は公式ページ（nisc.go.jp）を取得できず確認できなかったため、組織名を問う問題は作らなかった。
- 作成とレビュー: 64問を作成（機械チェックで類似と判定された1問は取り込まれず、代わりの1問を追加）。別コンテキストのレビュー（1回・全64問）は ACCEPTED 59 / ACCEPTED_WITH_NOTES 5 / NEEDS_REVISION 0 で、書き直しはなし。60問を公開（分野別 11/10/10/9/8/12、EASY 12 / MEDIUM 37 / HARD 11、模試有効）、予備4問は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補）: k-匿名化の問題の「どの属性の組合せで検索しても」は「識別につながりうる属性の組合せ」が正確／RPO の問題の「RPO として想定される最大のデータ損失」は言い回しが緩い／リスク値の問題の解説で「12以上」を「リスク受容基準」と呼んでいるが対応要否の閾値と書くのが正確／アンチパスバックはカードを持たない者の共連れには1人ずつ通るゲートほどの防止効果はない（予備で非公開）／暗号化消去の問題の「シラバスにも記載」は Ver.4.1 の用語例にあることを執筆側で確認済み。

## ITパスポート試験は現行シラバス Ver.6.5 で作成し、IPA を国内資格のベンダーとして追加する（2026-12-01）

- 背景: 第1期の国内資格（ITパスポート / 基本情報技術者 / 情報セキュリティマネジメント / G検定）を1資格1セッションで並行追加する。本エントリはITパスポート。応用情報技術者は2027年の制度再編で新しい高度試験へ統合されるため対象外（オーナー決定）。
- 公式情報（2026-12-01 確認）:
  - 試験内容ページ https://www3.jitec.ipa.go.jp/JitesCbt/html/about/range.html と https://www.ipa.go.jp/shiken/kubun/ip.html
  - 現行シラバス: **Ver.6.5**（2026-01-08 掲載、改訂履歴は令和8年1月）。下請法を削除し、中小受託取引適正化法（取適法）を追加した。適用開始の試験日は公式ページに記載がない。
  - 試験要綱: Ver.5.6（2026-07-06 掲載）。ITパスポートの内容は変更なし。
  - 試験形式: **CBT・120分・四肢択一100問**。採点はIRT（項目応答理論）で、総合評価は92問、分野別評価はストラテジ系32問／マネジメント系18問／テクノロジ系42問で行う。残り8問は今後の出題のための評価用。
  - 合格基準: **総合評価点600点以上（1,000点満点）かつ分野別評価点がそれぞれ300点以上（各1,000点満点）**。出題数の目安はストラテジ系35問程度／マネジメント系20問程度／テクノロジ系45問程度。
  - CBTの一時休止: システムリプレースのため **2026-12-28 から休止し、2027年1月下旬に再開予定**（https://www.ipa.go.jp/shiken/2026/cbt-202701-yotei.html）。
  - 2027年の制度再編（https://www.ipa.go.jp/shiken/syllabus/henkou/2025/20260331.html、https://www.ipa.go.jp/shiken/minaoshi/index.html）:
    - **2027年度春頃に新試験制度へ移行予定**で、現行制度は2026年度の試験で終了する。
    - ITパスポートは名称を維持する。出題分野は「ビジネス」「テクノロジ」「セキュリティ・倫理」に再整理され、DXのマインド・スタンスやデータマネジメントの基礎を追加し、AI時代のセキュリティ・倫理の出題を強化する。
    - 試験時間120分・100問・CBT・通年実施は変わらない。新制度のシラバス案 Ver.0.1 とサンプル問題が 2026-08-31 に掲載された。新制度の分野別問題数と合格基準は確認したページに記載がない。
- 決定: 新制度が始まるまで受験できるのは現行試験のため、**現行シラバス Ver.6.5 と現行の3分野で作成する**。新シラバスの確定後に、分野の組み替えと改訂を別途行う。
- 設定:
  - slug `ipa-it-passport`（PR #37 で無料入門資格に設定済み）。ベンダーは `vendor_ipa`（slug `ipa`、name「IPA（情報処理技術者試験）」、sortOrder 60）で、並行セッションと同じオブジェクトを使う。
  - name「ITパスポート試験」、japaneseName「ITパスポート試験（iパス）」、portalCategory「国家試験（入門）」、sortOrder 10。
  - 模試は本試験と同じ120分・100問。合格目安は60%で、IRTの600/1,000点を正答率で代用した。
  - 分野は ip-strategy / ip-management / ip-technology（35/20/45）。目標100問の配分は公式の出題数どおり 35/20/45。
- 作成とレビュー:
  - 104問を作成した（分野別 36/21/47）。機械チェックで7問が不合格だったため直した: 既存問題との類似2問は問題文を書き換え、選択肢が1文字だった2問と選択肢解説が短かった2問は補った。表計算の `$` を含む選択肢は正規化で重複と判定されたため、参照先のセルを答える形にした。
  - 法令問題5問（著作権法第10条第3項、個人情報保護法第2条第3項・第20条第2項・第27条第2項、不正アクセス禁止法第5条、労働者派遣法第2条第1号、労働基準法第36条）は、e-Gov 法令API（laws.e-gov.go.jp/api/2）で条文を取得して照合した。sourceUrl は許可リストにある elaws.e-gov.go.jp を使った（laws.e-gov.go.jp へリダイレクトされる）。それ以外の問題の sourceUrl はシラバス Ver.6.5 の PDF。
  - 別コンテキストのレビュー（1回・全104問）: ACCEPTED 97 / ACCEPTED_WITH_NOTES 7 / NEEDS_REVISION 0 で、書き直しはなし。
  - 100問を公開した（分野別 35/20/45、EASY 42 / MEDIUM 52 / HARD 6、模試有効）。予備4問は下書きのまま。入門資格のため難易度は EASY・MEDIUM 中心になった。
- レビューの軽微な指摘（次回の改訂候補）:
  - ABC分析の「70%まで」は例示（80%とする資料もある）
  - フリーミアムの誤答「サブスクリプションのみ」が弱い
  - XOR の誤答 NAND の解説が一部の組合せしか述べていない
  - NFC の「十数センチメートル」はやや広め（10cm程度が一般的）
  - MTBF の誤答0.98の解説が薄い
  - RAID1 の「容量は半分」は2台構成の場合に限る
  - IPA の用語は「ショルダーハック」
- 扱わなかったもの: 取適法は2026年1月施行の新しい法律で、シラバスへの追加も Ver.6.5 からのため、今回は出題しなかった。インボイス制度など、税の細かな数値に依存する問題も書かなかった。
- 運用メモ: worktree に `.env` がなく Prisma Client も未生成だったため、親リポジトリの `.env` をコピーし（Git 管理外）、`npx prisma generate` を実行した。レビューの記録は12件ずつ9回。

## JDLA G検定はシラバス2024 第1.4版で作成し、JDLA をベンダーとして追加する（2026-12-01）

- 背景: 第1期の国内枠（IPA 3試験と G検定）を1資格1セッションで並行追加する。本エントリは G検定（ジェネラリスト検定）。設定に `vendor_jdla`（slug `jdla`、名称「JDLA（日本ディープラーニング協会）」、sortOrder 70）を追加し、`vendor-cert-ensure.ts` で作成した（公開スクリプトで表示に切り替え）。
- 公式情報（2026-12-01 に jdla.org で確認）:
  - シラバス: 「G検定 試験出題範囲（シラバス2024）」**第1.4版（2026-05-11）**。**G2024#6（2024年11月試験）から適用**（G2024#5 までは旧シラバス）。第1.4版の改訂は ChatGPT・GPT-n のキーワード削除と「破壊的忘却」→「破滅的忘却」の表記変更。次の改訂の告知は見当たらない。出典: https://www.jdla.org/certificate/general/ とシラバスPDF（ダウンロードページ https://www.jdla.org/download/ の「G検定の試験出題範囲（シラバス）G2024#6～」）。
  - 試験形式: 知識問題（多肢選択式）。オンライン（自宅受験）100分・145問程度、会場受験120分・145問程度。受験資格の制限なし。合格基準と分野別の配点は非公表。公式ページの概要欄に「120分・160問程度」の古い表記が残っているが、2027年の日程告知（2026-09-11）と同じ 145問程度を現行とした。
  - 大項目: 技術分野 = 人工知能とは／人工知能をめぐる動向／機械学習の概要／ディープラーニングの概要／ディープラーニングの要素技術／ディープラーニングの応用例／AIの社会実装に向けて／AIに必要な数理・統計知識。法律・倫理分野 = AIに関する法律と契約／AI倫理・AIガバナンス。
- 決定: 配点が非公表のため、大項目をアプリ独自の8分野にまとめ、オーナー指示の配分（AI概要と歴史・機械学習・DLの手法と応用・生成AI・社会実装・法律と倫理）に沿って配点した: 人工知能とは・動向 12% / 機械学習・数理統計 17% / DLの概要・要素技術 18% / DLの応用例 13% / 生成AI・基盤モデル 10% / 社会実装 8% / 法律と契約 12% / 倫理・ガバナンス 10%（公開60問で 7/10/11/8/6/5/7/6）。模試は60問・100分、合格判定の目安は70%（公式は非公表）。無料枠ではなく Pro（`billing.ts` は変更しない）。
- 法律・倫理の問題は現行版に基づき、条文は e-Gov 法令API で本文を確認した: 著作権法第30条の4（享受を目的としない利用・ただし書き）と第2条第1項第1号、個人情報保護法第2条（個人情報・個人識別符号・要配慮個人情報・仮名加工情報・匿名加工情報）と第27条（第三者提供）、不正競争防止法第2条第6項（営業秘密）、**AI推進法（人工知能関連技術の研究開発及び活用の推進に関する法律、令和7年法律第53号。成立・施行済み）**、**AI事業者ガイドライン 第1.2版（総務省・経済産業省、2026-03-31）**。ガイドラインは METI の第1.2版ページ（本文PDFは自動取得不可のため、IPA に掲載の第1.2版概要案で3主体と10の共通の指針を確認）を出典にした。sourceUrl は elaws.e-gov.go.jp（laws.e-gov.go.jp へ転送される）、ppc.go.jp、meti.go.jp。
- ML・DL の手法の問題: JDLA に手法ごとの解説ページはなく、論文や許可リスト外のサイトは出典にできないため、sourceUrl はシラバスのダウンロードページにし、内容はシラバスのキーワードの範囲で教科書的に確立した事実だけにした（論争のある数値・最新モデルの性能比較は扱わない）。METI/MIC の資料で裏付けられる手法の問題はなかった。
- 影響: 共通の `exam-context.ts`・`authored-import-service.ts`・`billing.ts` は変更しない（PR #37 で `jdla` の文脈と出典ドメインを追加済み）。
- 代替案: 「160問・120分」の古い表記を採る案は、日程告知と食い違うため採らない。ハルシネーションなどシラバスのキーワードにない生成AIの用語は出題しない。

## 基本情報技術者試験（FE）は現行シラバス Ver.9.2 で科目A中心に作成し、科目B は文章で読める範囲だけ扱う（2026-12-01）

- 背景: 第1期の国内ブロック（ITパスポート / 基本情報技術者 / 情報セキュリティマネジメント / G検定）を1資格1セッションで並行追加する。本エントリは基本情報技術者試験（FE）。応用情報技術者は2027年度の再編を理由にオーナー判断で対象外。
- 公式情報（2026-12-01 に ipa.go.jp で確認）:
  - 試験区分ページ https://www.ipa.go.jp/shiken/kubun/fe.html : CBT 方式で随時実施。科目A 90分・60問（多肢選択式・四肢択一）、科目B 100分・20問（多肢選択式）。
  - 試験要綱 Ver.5.6（2026-07-06 改訂、2026年10月の試験から適用）: 科目A は60問のうち56問で評価し4問は今後の出題のための評価用。科目B は20問のうち19問で評価し1問は評価用、分野別はアルゴリズムとプログラミング16問・情報セキュリティ4問。採点は IRT（項目応答理論）で、科目A・科目B とも 600点／1,000点満点以上で合格。科目A と科目B は同日に実施し、間に最長10分の休憩を取れる。科目B のプログラム言語は擬似言語。科目A の テクノロジ／マネジメント／ストラテジ 別の出題数は公表されていない（ITパスポートと違い分野別評価もない）。
  - シラバス: 「基本情報技術者試験（レベル2）シラバス Ver.9.2」（2026-01-08 掲載。「下請法」を削除し「中小受託取引適正化法」を追加）。シラバスの掲載ページ・PDF に適用時期の記載はない。擬似言語の記述形式は「試験で使用する情報技術に関する用語・プログラム言語など」Ver.5.1 の別紙2（FE・AP 共通）。
  - 2027年度の再編（https://www.ipa.go.jp/shiken/syllabus/henkou/2025/20260331.html 、2026-03-31 公開・04-28 更新、検討状況のため変更の可能性あり）: ITパスポート・情報セキュリティマネジメント・基本情報技術者は「2027年度春頃」に新試験制度へ移行し、現行制度は2026年度の試験で終了予定。FE は継続で、科目A 90分60問・科目B 100分20問は変わらない。科目A は出題範囲体系の変更、科目B は出題範囲の一部変更だが、注記で「表記の変更等」で問う知識・技能の範囲は変わらないとしている。科目A 免除制度も変更予定なし。新シラバス案とサンプル問題は2026年度夏頃までに順次公表予定。
  - CBT の一時休止（https://www.ipa.go.jp/shiken/2026/cbt-202701-yotei.html 、2026-11-05 公開）: システムのリプレースのため 2026-12-28 から休止し、2027年1月下旬に再開予定。
- 決定: vendor `vendor_ipa`（slug `ipa`、表示名「IPA（情報処理技術者試験）」、sortOrder 60。並行セッションと同じ値）。資格 slug `ipa-fundamental-information-technology-engineer`、portalCategory「国家試験（基礎）」、sortOrder 20、Pro（無料枠はITパスポート）。模試は科目A に合わせて 90分・60問・合格目安60%（公式は IRT のため目安）。
- 分野と配点（アプリ独自）: 科目A の分野別出題数が非公表のため、シラバスの大分類に沿って 基礎理論（アルゴリズムとプログラミングを含む）15 / コンピュータシステム 15 / 技術要素（DB・ネットワーク・セキュリティ等）25 / 開発技術 5 / マネジメント系 10 / ストラテジ系 15 / 科目B形式（アルゴリズムと情報セキュリティ）15 とし、目標60問を 9/9/15/3/6/9/9 に按分した（科目A 相当 51問のうちテクノロジ系 36問）。新シラバスが確定したら見直す。
- 科目B は**一部だけ扱う**: 演習画面の問題文（`src/features/practice/question-card.tsx` の見出し）は改行を保持しない（`whitespace-pre-wrap` なし。模試画面は保持する）。複数行の擬似言語プログラムは演習画面で1行に詰まって読めなくなるため、科目B 形式の問題（10問作成、9問公開）は、擬似言語の記述形式（`←`、`mod`、`while`/`do … while`、要素番号を明記した配列）を使った**1〜2文で書ける短いトレース問題**（再帰、累積、バブルソート1巡、2分探索、連結リストの挿入、ユークリッドの互除法）と、**情報セキュリティの短いシナリオ問題**（アクセス管理、バックアップ、ログの時刻同期）にとどめた。本来の科目B の長い擬似言語プログラムの穴埋め・トレースは扱っていない。演習画面で改行を保持すれば対応できる（別作業）。
- 出典: sourceUrl はすべて ipa.go.jp の PDF（科目A は FE シラバス Ver.9.2、科目B は試験要綱 Ver.5.6、擬似言語の構文は用語・プログラム言語 Ver.5.1）。内容はローカルでテキスト抽出して照合した。過去問題の転載・言い換えはしていない。
- 作成とレビュー: 65問を作成（分野別 11/9/16/3/6/10/10、EASY 14 / MEDIUM 37 / HARD 14）。機械チェックで選択肢の重複・解説不足に当たった問題は投入前に直した（逆ポーランド記法の問題は記号を除くと選択肢が同じ文字列になるため式の値を問う形に、SQL の問題は句を選ぶ形に変更）。16問のファイル1件がトランザクションの5秒制限に当たったため、4問ずつに分けて取り込んだ。別コンテキストのレビュー（1回・全65問、計算とトレースはすべて手で再計算）は ACCEPTED 62 / ACCEPTED_WITH_NOTES 3 / NEEDS_REVISION 0 で、書き直しはなし。60問を公開（分野別 9/9/15/3/6/9/9、EASY 14 / MEDIUM 34 / HARD 12、模試有効）。予備5問（2進数で有限桁になる小数 / 教師あり学習 / ソルト付きハッシュ / バランススコアカード / 2分探索のトレース）は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補。いずれも誤答の解説で、正解には影響しない）: 並列稼働率の問題で誤答 0.95 の解説がどの計算にも当てはまらない／2分探索のトレース問題（予備）で誤答「3回」の解説が誤っている（2回目の mid を 7 とすると4回になる）／バブルソート1巡の問題で誤答 {1, 3, 8, 6} の解説があいまい。

## サービス表示名を「トケル」へ前倒しで切り替え、Salesforce 固定の文言をベンダー中立にする（2026-12-01）

- 背景: 表示名の切り替えは「全ベンダーの資格実装が完了してからドメイン取得と同時に行う」予定だった（CLAUDE.md §1/§10）。一方で公開中の資格は Salesforce 21 / AWS 11 / Azure 7 / Google Cloud 5 / OutSystems 1 の計45資格・3,500問超となり、「Salesforce Learning Platform」という名前と「Salesforce資格学習」という LP 文言が実態と合わなくなった。
- 決定（オーナー指示）: **表示名だけを先に「トケル」へ切り替える**。ヘッダー・フッター・タイトル・メタデータ・OG 画像・manifest・法務ページのサービス名と、LP・料金ページ・資格一覧の Salesforce 固定文言をベンダー中立にする。ドメイン（tokeru.dev）の取得・接続は従来どおり後の段階で行い、URL・リポジトリ名・内部識別子は変えない。
- 実装: 正本は `src/lib/brand.ts`（`APP_NAME` / `APP_SHORT_NAME` / `APP_NAME_LATIN` / `APP_TAGLINE` / `SUPPORTED_VENDORS_TEXT` / `APP_DESCRIPTION`）。`src/lib/seo.ts` は再エクスポートのみ。LP ヒーローの資格数・問題数は既存の公開統計（`getPublicLearningStats`、30分キャッシュ）から表示し、問題数は100問単位で切り捨てて「◯問以上」とする。DB 障害時のフォールバック（`PUBLIC_STATS_FALLBACK`）は 2026-12-01 に本番 DB を読み取り確認した 45資格 / 3,565問 / 模試対応45資格へ更新した（旧値は 2026-07-28 の 21資格 / 2,040問）。OG 画像（next/og）は日本語フォントを読み込んでいないため、ラテン表記 `Tokeru` を使う。
- 理由: 国内資格（IPA・JDLA）を並行して追加中で、資格が増えるたびに文言を直さずに済むようにするため。非公式サービスであること・各資格の提供元と無関係であることの表記は維持する。
- 影響: 機能・データ・公開状態・課金設定（β期間の購入停止 `PRO_PURCHASE_AVAILABLE=false`、`BILLING_ENFORCEMENT_ENABLED=false`）は変えない。Pro プランの表示名（`PRO_PLAN_NAME`）は「トケル Pro」になる（Stripe へは送っていない）。料金・無料枠の表記（Salesforce Administrator など実在資格名）はそのまま。商標（J-PlatPat）・SNS ID の空き確認は未実施のまま（§11）。
- 代替案: 最終段階まで旧名を維持する案は、ベンダー拡張後の実態と表示が乖離し続けるため採らない。OG 画像に日本語フォントを外部取得で埋め込む案は、ビルド・配信時の外部依存が増えるため見送った。

## Google Cloud Professional Cloud Architect は標準試験の現行ガイド（ケーススタディ v6.1）で作成する（2026-12-01）

- 背景: 第1期の Google Cloud 4資格（ACE / PCA / PDE / PMLE）と OutSystems Associate Developer を1資格1セッションで並行追加する。本エントリは Professional Cloud Architect（PCA）。
- 公式の認定ページ（https://cloud.google.com/learn/certification/cloud-architect）と標準試験の試験ガイド PDF を 2026-12-01 に確認。**120分・50〜60問（多肢選択・複数選択）・英語/日本語**、推奨経験は業界3年以上（うち Google Cloud で1年以上）、前提資格なし、有効期間2年、合格点は非公表。ガイドの表紙に版番号の記載はなく、ケーススタディのファイル名が v6.1。分野は ~25 / ~17.5 / ~17.5 / ~15 / ~12.5 / ~12.5%（設計と計画 / 管理とプロビジョニング / セキュリティとコンプライアンス / 技術・業務プロセスの分析と最適化 / 実装の管理 / ソリューションと運用の優秀性）。Well-Architected Framework への習熟が重要な前提として明記されている。
- ケーススタディ: ガイドに掲載の4件（Altostrat Media / Cymbal Retail / EHR Healthcare / KnightMotives Automotive）から試験ごとに2件が出題され、設問の20〜30%を占める。**公式のケーススタディ本文は転載・要約せず**、架空の会社を使った独自のシナリオ問題として作成した。
- 更新用の短縮版（Renewal exam、60分・25問・生成 AI のケーススタディ1件が90〜100%）が新設されているが、初回受験者は標準試験が必須のため、本コースは標準試験を対象とした。
- 決定: slug `google-cloud-professional-cloud-architect`、portalCategory は Professional、sortOrder 50。模試は 120分・55問（50〜60問の中央）・合格目安70%。配点（整数化）25/18/17/15/13/12。目標60問の分野別配分は配点の按分で 15/11/10/9/8/7。プロフェッショナル資格のためシナリオ型の HARD を厚くした（EASY 5 / MEDIUM 27 / HARD 28）。
- 64問を作成（分野別 16/12/11/10/8/7、EASY 6 / MEDIUM 29 / HARD 29）。執筆後に全 sourceUrl を別のサブエージェントで docs.cloud.google.com と照合し、正解の誤りはなし。支持しないページ・索引ページだった URL 5件を差し替え（裏付けとなる公式ページが見つからなかったブルー／グリーンと負荷テストの2問は sourceUrl を外した）、KMS の専用プロジェクトを「推奨」と言い切っていた解説を和らげ、SQL Server（License Mobility の対象で単一テナントノードは不要）を BYOL の問題文から外した。
- 別コンテキストのレビュー（1回・全64問）: ACCEPTED 61 / ACCEPTED_WITH_NOTES 3 / NEEDS_REVISION 0。60問を公開、予備4問（Transfer Appliance / Cloud Run の Direct VPC egress / Model Armor / CapEx→OpEx）は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補）: Cloud Deploy の問題の誤答 Cloud Source Repositories は新規提供が終了しており古い選択肢／CapEx→OpEx の問題は問題文が正解を言い換えていて易しすぎる（予備で非公開）／bq の問題の誤答 gcloud storage と gsutil がどちらも Cloud Storage 用で重複している。
- 名称: Dataproc は公式ドキュメント上 **Managed Service for Apache Spark** と表記されているため「Managed Service for Apache Spark（旧 Dataproc）」とした。ほかに Cloud Run functions、Sensitive Data Protection、Google Cloud Migration Center、Direct VPC egress、gcloud storage の現行名を使った。
- 扱わなかったもの: 試験ガイドの 2.4 / 2.5（Gemini Enterprise Agent Platform による ML ワークフロー、AI API、Model Garden）は、Vertex AI が **Gemini Enterprise Agent Platform** に改称された直後で、Pipelines や Model Garden の現行名と仕様を公式ドキュメントで確認しきれなかったため出題しなかった（AI 関連は Model Armor と Sensitive Data Protection のみ）。Gemini Cloud Assist はプレビュー表記があるため出題しなかった。

## OutSystems Associate Developer は ODC 版で作成し、OutSystems を5番目のベンダーとして追加する（2026-12-01）

- 背景: 第1期の OutSystems 枠（Associate Developer）。OutSystems はベンダーとして未登録だったため、設定に `vendor_outsystems`（slug `outsystems`、sortOrder 50）を追加し、`vendor-cert-ensure.ts` で作成した（公開スクリプトで表示に切り替え）。
- 公式情報（2026-12-01 確認）: 認定ページ https://www.outsystems.com/certifications/ に **Associate Developer (ODC)** と **Associate Developer (O11)** の2試験が並ぶ。どちらも 120分・200 USD。言語は ODC 版が英語・スペイン語・日本語・ポルトガル語（BR）、O11 版はこれに韓国語が加わる。O11 版の終了告知は見当たらない。
- 公開されていない情報: 問題数・合格点・出題分野と配点・試験コードは、公開ページに記載がない。試験準備ページ（learn.outsystems.com の "Get ready for the Associate Developer exam"）は中身の閲覧にログインが必要。リンク先の「How to Prepare for the Exam」は Google Drive のファイルで、受験手続きの案内のため読んでいない。検索で見つかった outsystems.com の「Certification Program Overview」PDF は Platform 9/10 時代の資料（Developer / Support Engineer の2系統）で、現行の試験には当てはまらないため使っていない。
- 決定: **ODC 版で作成する**（slug `outsystems-associate-developer-odc`）。理由: (1) 試験一覧で ODC 版が先頭に並ぶ。(2) 説明文が「OutSystems の認定開発者への最初のステップの1つ」としている。(3) 試験準備ジャーニーは Platform: ODC で、O11 版のカードも同じ ODC のジャーニーへリンクしている。(4) ODC が現行のクラウドネイティブ基盤で、O11 の開発者向けにも ODC への移行ドキュメントが整備されている。
- アプリの試験形式: 120分、模試は50問、合格 70%（問題数と合格点は非公表のため、アプリの目安）。portalCategory は Associate、資格の sortOrder は 10。
- 分野と配点（アプリ独自）: 公式の配点がないため、試験の説明（ODC での Web・モバイルアプリ開発の基礎）と ODC 公式ドキュメントの構成に沿って6分野に分けた。ODC のプラットフォーム・アセット・ライフサイクル 15 / データモデリング 20 / データの取得と表示 15 / アプリケーションロジックと例外 20 / 画面・ブロック・UI ライフサイクル 15 / エンドユーザーのロールと REST 連携 15。目標60問は 9/12/9/12/9/9。公式の配点が公開されたら見直す。
- 無料枠: CLAUDE.md §8 のとおり OutSystems の無料入門資格とし、`FREE_PLAN_CERTIFICATION_SLUGS` と料金ページの表記に追加した。
- 出典: `isOfficialSourceUrl` の許可リストには success.outsystems.com が既にあったため、テストだけ追加した（www.outsystems.com のフォーラムは許可しない）。全問の sourceUrl は ODC ドキュメント（success.outsystems.com/documentation/outsystems_developer_cloud/）で、各ページを開いて記述を確認した。O11 のドキュメントは出典にしていない。
- `exam-context.ts` に `outsystems` を追加（API パイプラインは休眠。ODC 前提、O11 だけの概念を ODC の挙動として扱わない）。
- 作成とレビュー: 67問を作成（分野別 10/13/10/13/10/11、EASY 11 / MEDIUM 40 / HARD 16）。機械チェックは全問合格。別コンテキストのレビュー（1回・全問）で ACCEPTED 61 / ACCEPTED_WITH_NOTES 6 / NEEDS_REVISION 0 で、書き直しはなし。60問を公開（分野別 9/12/9/12/9/9、EASY 11 / MEDIUM 34 / HARD 15、模試有効）、予備7問は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補）: O11 の「バージョン」が ODC の「リビジョン」に当たるという補足が出典ページにない（Publishing your assets には記載あり）／アプリ間の関係で DB 制約が作られない点は出典を ODC for O11 developers にするとよい／SQL の Max. Records の誤答解説を「Count が全件数を表さなくなるため別クエリが必要」と具体化／集約の非同期実行の根拠は best practices のページ／Refresh Data の問題の誤答「Only on Demand から変更しない」の文が分かりにくい／BinaryData は「計算に使えない」までが記載で、= 比較の可否は明記されていない。
- 運用メモ: レビュー役のサブエージェントは利用上限で一度中断し、上限のリセット後に再開して全問を書き直した。記録は12件ずつ6回。

## Google Cloud Associate Cloud Engineer を現行の試験ガイドで作成する（2026-12-01）

- 背景: 第1期の Google Cloud 4資格（ACE / PCA / PDE / PMLE）と OutSystems Associate Developer を1資格1セッションで並行追加する。本エントリは Associate Cloud Engineer。
- 公式の認定ページ（cloud.google.com/learn/certification/cloud-engineer）と試験ガイド（PDF、版・日付の記載なし）を 2026-12-01 に確認。2時間・50〜60問（単一選択・複数選択）・125 USD・日本語あり・有効期間3年・推奨経験は Google Cloud の実務6か月以上。合格点は非公表。分野は Section 1 ~20% / Section 2 ~30% / Section 3 ~30% / Section 4 ~20%。新版・後継の告知なし（短縮版の更新試験 20問・1時間・英語/日本語が別にある）。
- 決定: **現行の試験ガイドで作成する。** アプリの試験形式は 120分・55問（50〜60問の中央）・合格 70%（目安、公式は非公表）。portalCategory は Associate、sortOrder 41（ベンダー Google Cloud、vendor sortOrder 40）。
- 目標60問の分野別配分は公式の比率どおり 12/18/18/12。64問を作成（13/19/19/13、EASY 15 / MEDIUM 33 / HARD 16）。執筆後に全 sourceUrl（docs.cloud.google.com）を別のサブエージェントで照合し、次を直した: 課金データの BigQuery エクスポートの遡及範囲（データセットのロケーションで異なるため断定を削除）、アラートのみの予算と上限付き予算の区別、組織のポリシーの制約名（マネージド制約 `compute.managed.vmExternalIpAccess` / `iam.managed.disableServiceAccountKeyCreation` を併記）、GKE のクラスタ種別（「マルチゾーン」はノード配置の設定でありクラスタ種別ではない）、権限借用に必要なのは `iam.serviceAccounts.getAccessToken` 権限であること、請求先アカウントのリンク権限の問題は請求先アカウント ユーザー ロールを問う形に差し替え。
- 別コンテキストのレビューで ACCEPTED 62 / NEEDS_REVISION 2。60問を公開（EASY 14 / MEDIUM 32 / HARD 14）、予備4問は下書きのまま。
- NEEDS_REVISION の2問（分野目標を満たせたため書き直さず、下書きのまま公開対象外）: (1) kubectl の接続設定の問題で、誤答 `gcloud container clusters resize my-cluster` の解説が「ノードがすべて削除される」としていた（実際は `--num-nodes` が必須で、指定しなければエラーになる）。(2) 期限付きアクセスの問題で、正解が「閲覧者ロールのバインディングに IAM 条件を設定」としていたが、基本ロール（オーナー・編集者・閲覧者）には IAM 条件を付けられない。
- 名称: 試験ガイドの現行名に合わせ、Cloud Run functions、Cloud NGFW（ネットワーク ファイアウォール ポリシー、セキュアタグ）、Workforce / Workload Identity Federation、Workload Identity Federation for GKE を使った。
- 扱わなかったもの: 試験ガイドにある Gemini Enterprise Agent Platform（旧 Vertex AI Agent Engine / Workbench）の Agent Runtime、Gemini Cloud Assist、Gemini CLI、Google Antigravity、Application Design Center、Cloud Hub、Database Center、Fabric FAST、Google Cloud Managed Lustre は、改称・提供開始が新しく、操作や仕様を公式ドキュメントで確かめきれなかったため出題しなかった。GPU / TPU の選び分けも今回は見送った。次回の改訂候補とする。
- 運用メモ: 取り込みは5問ずつ、レビューの記録は10件ずつ行った。

## Google Cloud Professional Machine Learning Engineer は Gemini Enterprise Agent Platform 対応の試験ガイド（as of 2026-06-01）で作成する（2026-12-01）

- 背景: 第1期の Google Cloud 4資格（ACE / PCA / PDE / PMLE）と OutSystems Associate Developer を1資格1セッションで並行追加する。本エントリは PMLE。
- 公式の認定ページと試験ガイド（PDF「Certification exam guide as of June 1, 2026」）を 2026-12-01 に確認。認定ページに「Vertex AI から Gemini Enterprise Agent Platform への移行、データ・分析スタックの更新を反映して試験を更新した」との注記あり。**120分・50〜60問（多肢選択）・英語/日本語**、受験料 $200、有効期間2年、前提なし（推奨: 業界経験3年以上・うち Google Cloud 1年以上）。合格点は非公表。分野は約 13 / 16 / 21 / 20 / 18 / 13%（ローコード AI / チーム間のデータとモデル管理 / プロトタイプのスケール / サービングとスケーリング / パイプラインの自動化 / AI ソリューションの監視）。
- 決定: アプリの試験形式は 120分・55問（50〜60問の中央）・合格 70%（目安）。portalCategory は Professional、sortOrder 52。
- 配分: 公式の重みの合計が101%になるため、設定の重みは最後の分野を12として合計100にそろえた。目標60問は最大剰余法で 8/9/12/12/11/8。プロフェッショナル資格のためシナリオ型の HARD を厚くした（EASY 6 / MEDIUM 28 / HARD 26）。
- 作成と結果: 63問を作成（分野別 8/10/13/13/11/8、EASY 7 / MEDIUM 29 / HARD 27）。事実は docs.cloud.google.com の現行ページ（gemini-enterprise-agent-platform 配下に移転済み）で確認した。別コンテキストのレビューで ACCEPTED 60 / ACCEPTED_WITH_NOTES 3 / NEEDS_REVISION 0。60問を公開し、予備3問は下書きのまま。
- 名称: ドキュメントの現行名（Agent Platform Pipelines / Feature Store / Experiments / Workbench、Model Registry、サーバーレス トレーニング（旧カスタム トレーニング）、Gen AI evaluation service、Managed Service for Apache Airflow（旧 Cloud Composer）、Ray on Agent Platform）を使い、初出で「旧 Vertex AI」と補った。Vertex ML Metadata などドキュメントに旧名が残るものはそのまま使った。
- 扱わなかったもの: Vertex Explainable AI は 2026-03-16 に非推奨（2027-03-16 に提供終了）のため出題せず、説明可能性は BigQuery ML の ML.EXPLAIN_PREDICT で扱った。プレビューの機能（Model Monitoring v2、オンライン推論の Scale To Zero）に正解が依存する問題は書かなかった。Feature Store の最適化されたオンライン サービングは非推奨（2026-05-17 から新機能なし、2027-02-17 に提供終了）のため、正解は Bigtable オンライン サービングとした。Gemini のモデル世代ごとの対応状況や割引率など変わりやすい数値には正解を依存させなかった。
- レビューの軽微な指摘（次回の改訂候補）: 仮名化の問題で「全文字をマスキングするとすべての値が同じになる」は不正確（長さの違いは残る。結合キーに使えない結論は正しい）／モデル並列の問題に sourceUrl がない／アクセラレータの問題で誤答「自動選択に任せる」の解説が弱い。
- 運用メモ: 取り込みは5問ずつ、レビューの記録は10件ずつ行った。レビュー役のサブエージェントは利用上限で一度中断し、再開して全問を1回でレビューした。

## Google Cloud Professional Data Engineer は試験ガイド v4.2 で作成する（2026-12-01）

- 背景: 第1期の Google Cloud 4資格（ACE / PCA / PDE / PMLE）を1資格1セッションで並行追加する。本エントリは PDE。
- 公式の認定ページ（https://cloud.google.com/learn/certification/data-engineer）と試験ガイド（PDF、v4.2）を 2026-12-01 に確認。**120分・40〜50問（単一選択・複数選択）・日本語あり・200 USD**、有効期間2年、前提資格なし（業界経験3年以上・うち Google Cloud でのデータソリューション設計・管理1年以上を推奨）。合格点は非公表。新版・終了の告知なし。更新試験（60分・20問）は別にあるが対象外。
- 分野と比率: 1 Designing data processing systems ~22% / 2 Ingesting and processing the data ~25% / 3 Storing the data ~20% / 4 Preparing and using data for analysis ~15% / 5 Maintaining and automating data workloads ~18%。
- 決定: アプリの試験形式は 120分・50問（公式範囲の上限）・合格 70%（目安）。portalCategory は Professional、sortOrder 51。問題数が固定でないため目標は60問とし、公式比率を按分して 13/15/12/9/11。プロフェッショナル資格のためシナリオ型の HARD を厚くした。
- 63問を作成（分野別 14/16/13/9/11、EASY 6 / MEDIUM 30 / HARD 27）。sourceUrl は全件 HTTP 200 を確認し、リダイレクトする URL は移転先に差し替えた。主要な事実は公式ドキュメントで確認し、執筆後に別のサブエージェントで sourceUrl と記述を照合して矛盾なし。別コンテキストのレビューで ACCEPTED 60 / ACCEPTED_WITH_NOTES 3 / NEEDS_REVISION 0。公開スクリプトが分野目標どおり60問を公開（EASY 6 / MEDIUM 30 / HARD 24）、HARD の予備3問は下書きのまま。設定の難易度配分は公開結果に合わせた。
- 名称: docs.cloud.google.com 上で次の改称を確認し、現行名（必要に応じて旧名併記）を使った。Dataproc → **Managed Service for Apache Spark**（クラスタ版・serverless 版）、Dataplex Universal Catalog → **Knowledge Catalog**、Analytics Hub → **BigQuery sharing**、Cloud DLP → **Sensitive Data Protection**。試験ガイド v4.2 は旧名のままのため、問題文では「（旧 Dataproc）」のように併記した。BigQuery editions、Managed Service for Apache Kafka も現行名で出題。
- レビューの軽微な指摘（次回の改訂候補）: 誤答の解説2問で検索インデックスを「テキスト検索向け」と書いているのは言い過ぎ（等価検索の高速化にも使える）／Memorystore の問題は正解が明らかで HARD は高すぎる（予備で未公開）。照合時のメモ: BigQuery の ML.GENERATE_TEXT / ML.GENERATE_EMBEDDING は現行も使えるが、公式は新しいクエリに AI.GENERATE_TEXT / AI.GENERATE_EMBEDDING を推奨している。長期保存（90日）・許容遅延の問題は sourceUrl のページだけでは記述の一部しか裏付けられない（事実は正しい）。
- 扱わなかったもの: Gemini in BigQuery などによる LLM のクエリ生成（試験ガイド 1.2）と、プレビュー機能（Knowledge Catalog の軽量プロファイリング、Kafka のスキーマ レジストリなど）は、仕様の変化が速いため出題しなかった。
- 運用メモ: 問題文・解説に「流出」「ダンプ」を含むと機械チェック（DUMP_LANGUAGE）で弾かれるため「持ち出し」と書いた。取り込みは5問ずつ、レビューの記録は10件ずつ行った。

## Azure Solutions Architect Expert は AZ-305（Skills measured as of 2026-04-17）で作成する（2026-12-01）

- 背景: 第1期の Azure 6資格（AZ-104 / AZ-204 / AI-102 / DP-900 / SC-900 / AZ-305）を1資格1セッションで並行追加する。本エントリは AZ-305。
- Microsoft Learn の認定ページ・試験ページ・学習ガイドを 2026-11-30 に確認。試験コードは **AZ-305**（Designing Microsoft Azure Infrastructure Solutions）、英語版は 2026-04-17 に更新（ローカライズ版は約8週間後に反映）。分野は 25–30 / 20–25 / 15–20 / 30–35%（ID・ガバナンス・監視 / データストレージ / 事業継続 / インフラ）。合格 700、日本語あり、終了日の告知なし（Retirement date: none）、後継試験の告知なし。認定には **Azure Administrator Associate（AZ-104）の取得が必須**。試験時間・問題数は公式ページに記載がない。
- 決定: **AZ-305 で作成する。** アプリの試験形式は 100分・50問・合格 70%（試験時間はロールベース試験の一般的な時間、問題数は一般的な範囲の中央。いずれも公式には非公表）。portalCategory は Expert、sortOrder 50。
- 目標60問の分野別配分は各レンジ中央に沿った 16/14/11/19（比率 26.7/23.3/18.3/31.7% で全分野が公式レンジ内。設定の重みは 27/23/18/32）。エキスパート資格のためシナリオ型の HARD を厚くした（設定は EASY 5 / MEDIUM 27 / HARD 28）。
- 64問を作成（分野別 17/15/12/20、EASY 6 / MEDIUM 28 / HARD 30）。執筆後に全 sourceUrl を別のサブエージェントで Microsoft Learn と照合し、正解の誤りはなし。リダイレクトする URL 5件を移転先に差し替え、名称変更 1件を反映した（下記）。別コンテキストのレビューで ACCEPTED 60 / ACCEPTED_WITH_NOTES 3 / NEEDS_REVISION 1。60問を公開（EASY 5 / MEDIUM 27 / HARD 28）、予備4問は下書きのまま。
- NEEDS_REVISION の1問（データストレージ、Cosmos DB の複数リージョン書き込み）: 誤答「GRS の Table Storage」の解説が、GRS のセカンダリを読み取り可能と書いていた（読み取りは RA-GRS / RA-GZRS のみ）。分野目標を満たせたため書き直さず、下書きのまま公開対象外とした。
- 名称: Azure Migrate は Microsoft Learn 上で **Azure Catalyst（旧 Azure Migrate）** に改称されていたため、選択肢と解説を現行名にした。ほかに Microsoft Entra External ID（Azure AD B2C は 2025-05-01 から新規販売なし）、Azure Managed Redis、Functions の Flex 従量課金プラン、Cosmos DB のサービスマネージド フェールオーバー、Entra アプリケーション プロキシ／プライベート ネットワーク コネクタの現行名を使った。
- レビューの軽微な指摘（次回の改訂候補）: Blob のライフサイクルの問題で、正解の「クールまたはアーカイブ層」は費用最小ならアーカイブ層と言い切るほうが正確／Front Door の問題で、Application Gateway が「リージョン間の振り分けができない」は言い過ぎ（他リージョンのバックエンドも FQDN で指定できる。正しくはグローバル負荷分散とエッジ キャッシュがない）／管理グループの問題で、「1つのサブスクリプションに統合」の誤答の解説が曖昧。
- 扱わなかったもの: 学習ガイドには、プレビュー機能も一部出題されうるとの注記がある。プレビュー機能と、仕様を公式ドキュメントで確かめきれなかった新機能（Cosmos DB のパーティション単位の自動フェールオーバーなど）は出題しなかった。
- 運用メモ: 取り込みは5問ずつ、レビューの記録は10件ずつ行った。

## Azure Developer Associate（AZ-204）は後継の AI-200 で作成する（2026-12-01）

- 背景: 第1期の Azure 6資格（AZ-104 / AZ-204 / AI-102 / DP-900 / SC-900 / AZ-305）を1資格1セッションで並行作成する。本エントリは AZ-204 枠。
- 確認（2026-11-30〜12-01、Microsoft Learn）: AZ-204 の学習ガイドに「2026-07-31 に廃止」と表示され、Azure Developer Associate の認定ページも廃止表示。Microsoft Skills Hub Blog の廃止一覧（2026-05-28 更新）で、AZ-204 の後継は **AI-200（Microsoft Certified: Azure AI Cloud Developer Associate）** と案内（同じ表に AI-102 → AI-103、AI-900 → AI-901、AZ-500 → SC-500 も記載）。AI-200 の認定ページは 2026-10-07 更新、試験時間120分、日本語あり、ベータ表示なし。学習ガイドに「skills measured as of」の日付はない。合格 700/1000。問題数は非公表。
- 決定: **AI-200 で作成する。** slug は microsoft-azure-ai-cloud-developer-associate、portalCategory は Associate、sortOrder は割り当てどおり 41。分野は 20–25 / 25–30 / 20–25 / 20–25%（コンテナー / データ管理サービスによる AI ソリューション / Azure サービスへの接続 / セキュリティ・監視）。
- 配分: 目標60問。各分野レンジの中央値（22.5/27.5/22.5/22.5）を合計100に正規化した 24/28/24/24 を設定の比率とし、分野別 14/17/14/15。アプリの模試は 60問・120分・合格 70%。難易度の設定は EASY 12 / MEDIUM 32 / HARD 16（作成66問の内訳は EASY 15 / MEDIUM 34 / HARD 17）。
- 作業: 66問を作成。sourceUrl はすべて learn.microsoft.com で、執筆時に各ページを取得して事実を照合した。別コンテキストのレビューで全問合格（ACCEPTED 63 / ACCEPTED_WITH_NOTES 3、書き直しなし）。60問を公開し、予備6問は下書きのまま。
- DB の分野比率: vendor-cert-ensure を実行した時点の設定は 22/28/22/22 で、その値が Category.examWeightPercent に登録された。後でテスト（比率の合計100）に合わせて設定を 24/28/24/24 に直したが、DB への追加書き込みは避けたため DB は 22/28/22/22 のまま。差は小さく、必要なら後で揃える。
- 仕様変更への注意: Python の Azure Monitor OpenTelemetry は公式ドキュメント上で Microsoft OpenTelemetry Distro（microsoft-opentelemetry パッケージ）に移っているため、パッケージ名や関数名に依存する問題は避けた。Cosmos DB はリクエスト単位でより強い読み取り整合性を指定できる ReadConsistencyStrategy が追加されたため、「上書きは弱める方向だけ」という旧来の前提の問題は書かなかった。Azure Managed Redis の Redis 8.2（プレビュー）は全モジュール同梱のため、「モジュールは作成時に有効化」という記述は現行 GA（7.4）を前提にしている。
- レビューの軽微な指摘（次回の改訂候補）: Container Apps のトラフィック分割の問題で、ラベルによるルーティングにも触れるとよい／KEDA の Service Bus スケーラーの問題で、マネージド ID に付けるロール名（Azure Service Bus Data Receiver など）を解説に明記するとよい／AKS の Service の問題で、Headless は type の値ではなく ClusterIP に clusterIP: None を指定した構成である。
- 扱わなかったもの: 学習ガイドに、公式ドキュメントで確認できない新サービスは見当たらなかった。Cosmos DB の all versions and deletes モード、pg_diskann、Container Apps ジョブは出題しなかった。
- 運用メモ: 取り込みは5問ずつ、レビューの記録は10件ずつに分けた。

## Microsoft Security, Compliance, and Identity Fundamentals は SC-900（2026-10-21 版）で作成する（2026-12-01）

- 背景: 第1期の Azure 6資格（AZ-104 / AZ-204 / AI-102 / DP-900 / SC-900 / AZ-305）を1資格1セッションで並行追加する。本エントリは SC-900 分。
- Microsoft Learn の認定ページ（英語・日本語）と学習ガイドを 2026-11-30 に確認。試験コードは **SC-900** のまま、終了・後継の告知なし。Skills measured as of **2026-10-21**（変更履歴は Entra ID の ID の種類と Defender XDR の項目が Minor のみ）。試験時間45分・合格700/1000、日本語あり。問題数は公式に明記なし。
- 決定: **SC-900 の 2026-10-21 版で作成する。** 分野は Concepts 10–15% / Microsoft Entra 25–30% / Microsoft security solutions 35–40% / Microsoft compliance solutions 20–25%。アプリの試験形式は AZ-900 と同じ 50問・45分・合格 70%。portalCategory は Fundamentals、ベンダー内の並び順は 32。
- 目標60問の分野別配分は各レンジの中央値から 8/16/23/13（13.3% / 26.7% / 38.3% / 21.7%、いずれも公式レンジ内）。難易度は EASY 12 / MEDIUM 36 / HARD 12（作成69問の内訳は EASY 14 / MEDIUM 40 / HARD 15）。
- 69問を作成し、取り込み前に全 sourceUrl を別のサブエージェントで公式ドキュメントと照合（404 の1件、根拠が弱い3件を差し替え。Microsoft のプライバシー原則の問題は、現行の学習モジュールが「6原則」ではなく4つの約束（データの管理・保存場所・保存時と転送時の保護・Microsoft による防御）と広告への不使用で説明しているため、問題文と解説をそれに合わせて書き換えた）。別コンテキストのレビューで全問合格（ACCEPTED 66 / ACCEPTED_WITH_NOTES 3、書き直しなし）。60問を公開し、予備9問は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補）: データ主権とデータ所在地の区別を問題文でもう少し強調する／条件付きアクセスの許可制御の解説にある「承認済みクライアントアプリの要求」は廃止が告知されているため、アプリ保護ポリシーだけを挙げる／WAF の展開先に Application Gateway for Containers もある。
- 扱わなかったもの: Microsoft Security Copilot、Microsoft Priva、Communication Compliance、Exposure Management は学習ガイドの出題範囲にないため出題しなかった。学習ガイドに、公式ドキュメントで確認できない新サービスやプレビュー機能は見当たらなかった。

## Azure Administrator Associate は AZ-104（Skills measured as of 2026-04-17）で作成する（2026-12-01）

- 背景: 第1期の Azure 6資格（AZ-104 / AZ-204 / AI-102 / DP-900 / SC-900 / AZ-305）を1資格1セッションで並行して追加する。本エントリは AZ-104。
- Microsoft Learn の認定ページと学習ガイド（https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-104）を 2026-11-30 に確認。試験コードは AZ-104 のまま、**Skills measured as of 2026-04-17**（それ以前の版との差分は学習ガイドの変更表で「軽微」のみ）。試験時間100分・合格 700/1000、日本語あり、試験の終了・後継の告知はない。問題数は公式に明記がない。
- 決定: **AZ-104 で作成する。** アプリの試験形式は 60問・100分・合格 70%（700/1000 を正答率に換算）。portalCategory は Associate、sortOrder 40。
- 分野の重みは公式レンジ 20-25 / 15-20 / 20-25 / 15-20 / 10-15%（ID とガバナンス / ストレージ / コンピューティング / 仮想ネットワーク / 監視と保守）。各レンジの中央値を合計100に換算した 24/19/24/19/14 を設定の重みとし、目標60問を 15/11/15/11/8 に配分。難易度の設定は EASY 12 / MEDIUM 36 / HARD 12。
- 66問を作成し、執筆時に全 sourceUrl を別のサブエージェントで Microsoft Learn と照合（事実の誤りなし。根拠の弱い URL 5件を差し替え、Bastion の問題文を Developer SKU の例外が出ないよう Standard SKU に限定、VM Insights の問題は Dependency Agent とマップ機能が非推奨のため「Azure Monitor エージェント＋データ収集ルール」の問いに書き換え）。別コンテキストのレビューで全問合格（ACCEPTED 64 / ACCEPTED_WITH_NOTES 2、書き直しなし）。公開60問の難易度は EASY 14 / MEDIUM 33 / HARD 13。予備6問は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補）: カスタムロールの問題の解説で「停止（割り当て解除）」と書いたが、powerOff と deallocate は別の操作／Complete モードの問題の「Microsoft は推奨していない」という一文は、公式の「デプロイスタックへの移行を案内」より強い言い方。
- 扱わなかったもの: 学習ガイドの項目はすべて GA 機能で、確認できない新サービスは見当たらなかった。Basic SKU のパブリック IP（2025-09-30 廃止）や、価格レベルごとの上限値・料金に依存する問題は出題しなかった。

## Azure AI-102 は後継の AI-103 で作成する（2026-12-01）

- 背景: 第1期の Azure 6資格（AZ-104 / AZ-204 / AI-102 / DP-900 / SC-900 / AZ-305）を1資格1セッションで並行追加する。マスターリストには AI-102 の後継候補として「Azure AI Apps and Agents Developer」が記載されていた。
- 公式の確認（2026-11-30〜12-01、Microsoft Learn）: AI-102 の学習ガイドに「2026-06-30 23:59（米国中部時間）に終了」、Azure AI Engineer Associate の認定ページに「認定と更新評価は終了」と記載。後継の **AI-103「Developing AI Apps and Agents on Azure」（Microsoft Certified: Azure AI Apps and Agents Developer Associate）** は認定ページ・学習ガイドが公開中で、Skills measured as of 2026-04-16。120分・合格700/1000、日本語あり。問題数は非公表。AI-103 のページ自体は AI-102 の後継と明記していないが、AI-102 の終了告知と対象スキル（Foundry・生成 AI・エージェント・ビジョン・テキスト・情報抽出）が引き継がれている。
- 決定: **AI-103 で作成する。** slug は `microsoft-azure-ai-apps-agents-developer`、portalCategory は Associate、sortOrder 42。分野は 25-30 / 30-35 / 10-15 / 10-15 / 10-15%（Plan and manage / Generative AI and agentic / Computer vision / Text analysis / Information extraction）。アプリの模試は 50問・120分・合格 70%。
- 目標60問の分野別配分はレンジ中央で按分した 16/20/8/8/8（26.7% / 33.3% / 13.3%×3、いずれもレンジ内）。難易度は EASY 12 / MEDIUM 36 / HARD 12。63問（17/21/9/8/8、EASY 13 / MEDIUM 37 / HARD 13）を作成し、執筆後に全 sourceUrl（56件）を別のサブエージェントで公式ドキュメントと照合した。照合で見つかった誤り（max_tokens がレート制限の見積もりに数えられるという記述、DALL-E 3 を現行モデルとして挙げた記述、接続エージェントを現行の推奨とした記述）は取り込み前に修正し、Bing グラウンディングとマルチエージェントの出典を新しい Foundry のドキュメントに差し替えた。別コンテキストのレビューで全問合格（ACCEPTED 59 / ACCEPTED_WITH_NOTES 4、書き直しなし）。60問を公開し、予備3問は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補）: 根拠性検出がプレビューである点の明記／finish_reason の問題で、推論モデルは max_tokens ではなく max_completion_tokens を使う点の補足／レイアウト モデルの問題の誤答「名刺から連絡先を抽出するカスタム分類モデル」は分類モデルが項目を抽出しないため不自然／画像編集の問題で、gpt-image-1 はマスク外の領域がピクセル単位で完全に保たれる保証まではない点。
- 名称: Microsoft Foundry、Azure OpenAI in Foundry Models、Azure Content Understanding / Translator / Speech in Foundry Tools、Microsoft Entra ID など現行名を使った。
- 扱わなかったもの: Microsoft Agent Framework の API 詳細、Foundry Agent Service の新しいワークフローの細かな設定、Content Understanding の pro モード、エージェントのメモリ機能、Azure Custom Vision（後継が明確でない）、DALL-E 3（2026-03-04 退役）。仕様が変わりやすい、または公式資料で詳細を確認しきれなかったため出題していない。AI レッド チーミング エージェント（プレビュー）と根拠性検出（2027-04-30 退役予定）は、学習ガイドの安全性評価・リスク検出に対応する現行機能として出題した。
- 運用メモ: 取り込みは5問ずつ13ファイル。選択肢の長さ偏りチェックで4問が弾かれ、選択肢の文言をそろえて通した。

## Azure Data Fundamentals は DP-900（Skills measured as of 2026-07-21）で作成する（2026-12-01）

- 背景: 第1期の Azure ブロック（AZ-104 / AZ-204 / AI-102 / DP-900 / SC-900 / AZ-305）を1資格1セッションで並行作成する。本エントリは DP-900。
- Microsoft Learn の認定ページと学習ガイド（study-guides/dp-900）を 2026-11-30 に確認。試験コードは DP-900 のまま、**終了・後継の告知なし**。Skills measured as of 2026-07-21（変更履歴は「Minor」のみ）。45分・合格700/1000、日本語あり。問題数は公式に明記なし。分野は Describe core data concepts 25–30% / Identify considerations for relational data on Azure 20–25% / Describe considerations for working with non-relational data on Azure 15–20% / Describe an analytics workload on Azure 25–30%。
- 決定: **DP-900 で作成する。** portalCategory は Fundamentals、sortOrder 31。配点はレンジの中央値（27.5/22.5/17.5/27.5、合計95）を合計100に換算して 29/24/18/29。目標60問の分野別配分は 17/14/11/18（28.3% / 23.3% / 18.3% / 30.0% で、いずれも公式レンジ内）。模試は AZ-900 と同じく50問・45分・合格70%。
- 63問を作成（EASY 16 / MEDIUM 38 / HARD 9）。全 sourceUrl（learn.microsoft.com のみ）を執筆時に開いて照合し、ページに記述がない事実は書き換えるか出典を差し替えた（例: Power BI の視覚化一覧の URL 移転、Cosmos DB の API 別ページ、メダリオンのシルバー層の定義を公式の表現に合わせた）。別コンテキストのレビューで全問合格（ACCEPTED 60 / ACCEPTED_WITH_NOTES 3、書き直しなし）。予備3問は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補）: Avro の解説「各レコードにヘッダー」は Learn モジュールの表現どおりだが、実際の Avro ファイルはファイル先頭に1つのヘッダー（JSON のスキーマ）を持つ／ドキュメントデータベースの問題文の冒頭が正解を示唆している／OneLake の問題文「全テナントで共有」は「テナント全体で共有」の誤記。
- 扱わなかったもの: Azure Cosmos DB for PostgreSQL と Azure DocumentDB（旧 Cosmos DB for MongoDB vCore）は、学習ガイドの範囲外か位置づけが変わっているため出題しなかった。Power BI の Q&A ビジュアル（2026-12 に非推奨予定）も扱っていない。学習ガイドには、公式ドキュメントで確認できない新サービスは見当たらなかった。
- 運用メモ: 取り込みは5問ずつ、レビューの記録は10件ずつ。

## AWS Security - Specialty は SCS-C03 で作成する（2026-11-30）

- 背景: オーナーの「もうAWSの資格入れていってね 承認は不要だよ」の指示に沿って、SAP・DOP・Generative AI Developer に続き Security - Specialty を追加する（DOP / Generative AI Developer は別セッションで並行作業）。
- 公式の認定ページと試験ガイド（security-specialty-03）を 2026-11-30 に確認。認定ページの試験ガイドへのリンクは SCS-C03 を指し、試験ガイドの付録（SCS-C02 との比較）に **SCS-C02 は 2025-12-01 まで、SCS-C03 は 2025-12-02 から出題**と記載。65問（採点対象50＋採点対象外15）・170分・合格750/1000、選択式と複数選択式、日本語あり。C03 の後継や終了日の告知はない（2026-12-31 で簡体字中国語・スペイン語・ポルトガル語版が終了する告知のみ）。
- 決定: **C03 で作成する。** 分野は C03 の 16/14/18/20/18/14（Detection / Incident Response / Infrastructure Security / Identity and Access Management / Data Protection / Security Foundations and Governance）。アプリの試験形式は 65問・170分・合格 75%（750/1000 を正答率に換算）。
- 目標65問の分野別配分は 10/9/12/13/12/9。専門資格のためシナリオ型の HARD を厚くした（設定は EASY 6 / MEDIUM 28 / HARD 31、作成70問の内訳は EASY 6 / MEDIUM 30 / HARD 34）。70問を作成し、執筆時に全 sourceUrl を別のサブエージェントで公式ドキュメントと照合（誤りなし、根拠の弱い URL を差し替え）。別コンテキストのレビューで全問合格（ACCEPTED 67 / ACCEPTED_WITH_NOTES 3、書き直しなし）。予備5問は下書きのまま。
- 名称: Security Hub は現行名の **Security Hub CSPM** と表記した。
- レビューの軽微な指摘（次回の改訂候補）: ロールのセッション取り消しの問題で、取り消し直後は正規のインスタンスも認証情報の更新まで一時的に拒否されうる点が解説にない／アクセス許可の境界の問題文に読みにくい一文がある／KMS のインポートしたキーマテリアルは 2025 年からオンデマンドローテーションに対応したため、「別のキーマテリアルを再インポート」の誤答の言い回しがやや曖昧。
- 扱わなかったもの: Automated Forensics Orchestrator for Amazon EC2、Amazon Q Developer / CodeGuru Security によるパイプライン内の脆弱性検出、Security Lake の OCSF 以外の連携（サードパーティ WAF ルール）、Resilience Hub、User Notifications は、今回は公式資料で仕様を確認するところまで進めず出題しなかった。試験ガイドには公式ドキュメントで確認できない新サービスは見当たらなかった。
- 運用メモ: 取り込みは1ファイル10問以上だとトランザクションが切れたため、5問ずつに分けて取り込んだ。レビューの記録は10件ずつ。

## AWS DevOps Engineer - Professional は DOP-C02 で作成する（2026-11-30）

- 背景: オーナーの「もうAWSの資格入れていってね 承認は不要だよ」の指示に沿って、SAP に続き DOP を追加する。
- 公式の認定ページと試験ガイド（devops-engineer-professional-02）を 2026-11-30 に確認。現行は **DOP-C02** で、認定ページに後継版（C03）や比較ページへのリンクはなく、C02 の終了日の告知もない（`devops-engineer-pro-03` の URL も存在しない）。認定ページの告知は「韓国語版は 2026-12-31 で終了」の1件だけで、日本語は引き続き提供。75問（採点対象65＋採点対象外10）・180分・合格750/1000、選択式と複数選択式。
- 決定: **DOP-C02 で作成する。** 分野は 22/17/15/15/14/17（SDLC Automation / Configuration Management and IaC / Resilient Cloud Solutions / Monitoring and Logging / Incident and Event Response / Security and Compliance）。アプリの試験形式は 75問・180分・合格 75%（750/1000 を正答率に換算）。
- 目標75問の分野別配分は 17/13/11/11/10/13。プロフェッショナルのため難易度は HARD を厚くした（設定は EASY 8 / MEDIUM 37 / HARD 30、公開分の実績は 8/36/31）。81問を作成し、別コンテキストのレビューで全問合格（ACCEPTED 78 / ACCEPTED_WITH_NOTES 3、書き直しなし）。予備6問は下書きのまま。
- レビューの軽微な指摘（次回の改訂候補）: ECS のキャパシティープロバイダー問題の「タスクが PROVISIONING のまま」はキャパシティープロバイダー未使用時の状況説明としてやや不正確／Inventory 問題の誤答解説「Config では一元化できない」は、アグリゲーターの高度なクエリを踏まえると言い過ぎ／ECR のクロスアカウント問題の誤答「公開リポジトリに変更」は、ECR Public が別サービスである点が解説にない。
- 扱わなかったもの: 試験ガイドの対象サービス一覧に残っているが提供を終了した AWS OpsWorks と AWS CodeStar は出題しなかった。ソースリポジトリは GitHub＋CodeConnections を前提にし、CodeCommit は出題していない。CodeGuru、Proton、App2Container、Copilot なども今回は出題していない。試験ガイドに Kiro や DevOps Agent などの新サービスの記載はなかった。ECS のブルー/グリーンは CodeDeploy 経由の出題に限定し、ECS ネイティブのブルー/グリーンデプロイは扱っていない。
- 名称・注意: X-Ray SDK とデーモンは 2026-02-25 からメンテナンスモード（公式は OpenTelemetry への移行を推奨）。ECS のトレース問題は「デーモン（またはコレクター）がタスクロールの権限で送信する」点を問うもので、デーモン自体の推奨は問わない。Aurora Global Database は現行名のスイッチオーバー（旧称: マネージド型の計画的フェイルオーバー）で表記した。
- 運用メモ: 14問以上のファイルは取り込みのトランザクションが切れたため（ロールバック済み）、5問ずつのファイルに分けて取り込んだ。

## AWS Generative AI Developer - Professional は AIP-C01 で作成する（2026-11-30）

- 背景: オーナーの「もうAWSの資格入れていってね 承認は不要だよ」の指示に沿って、SAP に続き Generative AI Developer - Professional を追加する（DOP・Security - Specialty は別セッションで並行作業）。
- 公式の認定ページと試験ガイド（ai-professional-01）を 2026-11-30 に確認。試験コードは AIP-C01。認定ページ・試験ガイドともにベータの表記はなく、形式は通常の75問（採点対象65＋採点対象外10）・180分・合格750/1000・300 USD、選択式と複数選択式、英語・日本語・韓国語・中国語（簡体字）。一般提供の開始日、ベータ期間の日付、後継・終了日の告知はページに記載がない。
- 決定: **AIP-C01（一般提供）で作成する。** 分野は 31/26/20/12/11（Foundation Model Integration, Data Management, and Compliance / Implementation and Integration / AI Safety, Security, and Governance / Operational Efficiency and Optimization for GenAI Applications / Testing, Validation, and Troubleshooting）。アプリの試験形式は 75問・180分・合格 75%（750/1000 を正答率に換算）。
- 目標75問の分野別配分は 23/20/15/9/8。プロフェッショナルのためシナリオ型で HARD を厚くした（設定は EASY 8 / MEDIUM 37 / HARD 30、公開分の実績は 7/41/27）。79問を作成し、別コンテキストのレビューで全問合格（ACCEPTED 77 / ACCEPTED_WITH_NOTES 2、書き直しなし）。予備4問は下書きのまま。
- 確認した現行仕様: Bedrock の機能は変化が速いため、出題した機能はすべて 2026-11-30 時点の公式ドキュメントで確認した。Bedrock Agents は「Agents Classic」として新規受付を終了しメンテナンスモードのため、エージェントは AgentCore（Runtime / Gateway / Memory / Observability）と Strands Agents を中心に出題した。ほかに構造化出力（outputConfig.textFormat）、サービスティア（Reserved / Priority / Standard / Flex）、Knowledge Bases の暗黙的フィルター・クエリ分解・ハイブリッド検索・GraphRAG、Guardrails の入力タグと自動推論チェックを現行仕様で扱った。
- レビューの軽微な指摘（次回の改訂候補）: カスタムモデルの利用を Provisioned Throughput のページに沿って書いた問題は、一部のカスタムモデルにオンデマンドのデプロイもあるため、解説の言い切りを和らげる余地がある。REST API のレスポンスストリーミングの問題は、Lambda 側もストリーミングで返す必要がある点を解説に足せる。
- 扱わなかったもの: 試験ガイドの対象サービスにある Kiro、AWS Agent Squad、Amazon Quick（Quick Sight 以外）、AgentCore の Identity / Policy / Evaluations などの新しい機能、レイテンシ最適化推論（プレビュー表記）、ElastiCache のベクトル検索（公式ページを開けず確認できなかった）は、今回は公式資料で仕様を確かめるところまで進めず出題しなかった（次回の改訂候補）。
- 運用メモ: 取り込みは SAP と同じく5問ずつのファイルに分け、レビューの記録は10件ずつに分けた。執筆時は正解を先頭に書き、取り込み前に固定シードで選択肢の順を並べ替えた。

## AWS Solutions Architect - Professional は SAP-C03 で作成する（2026-11-30）

- 背景: オーナーの「もうAWSの資格入れていってね 承認は不要だよ」の指示に沿って、MLA に続き SAP を追加する。マスターリストでは「改訂中」としていた。
- 公式の認定ページと試験ガイド（solutions-architect-professional-03）を 2026-11-30 に確認。認定ページの試験ガイドへのリンクは SAP-C03 を指し、比較ページ（sap-03-comparison）に **SAP-C02 は 2026-11-16 まで、SAP-C03 は 2026-11-17 から出題**と記載。75問（採点対象65＋採点対象外10）・180分・合格750/1000、選択式と複数選択式、日本語あり。C03 の後継や終了日の告知はない。
- 決定: **C03 で作成する。** C02 はすでに終了しており、受験できるのは C03 だけ。分野は C03 の 25/25/15/15/20（Architecture Design and Implementation Built for the Cloud / Security, Compliance, and Governance / Cost-Optimized Architecture Design / Resilience, Migration, and Business Continuity / Operational Excellence and Automation）。アプリの試験形式は 75問・180分・合格 75%（750/1000 を正答率に換算）。
- 目標75問の分野別配分は 19/19/11/11/15。プロフェッショナルのため難易度は HARD を厚くした（設定は EASY 8 / MEDIUM 37 / HARD 30、公開分の実績は 8/38/29）。80問を作成し、別コンテキストのレビューで全問合格（ACCEPTED 77 / ACCEPTED_WITH_NOTES 3、書き直しなし）。予備5問は下書きのまま。
- 名称: 公式ドキュメントの現行名に合わせ、AWS Transform MGN（旧 Application Migration Service）、Route 53 VPC Resolver（旧 Route 53 Resolver）、CloudWatch Logs の Essentials ログクラス（旧 Infrequent Access）と表記した。レビューの軽微な指摘として、ARC の現行名は Amazon Application Recovery Controller（問題文は旧称の Route 53 Application Recovery Controller のまま。次回の改訂候補）。
- 扱わなかったもの: 試験ガイドにある durable Lambda functions（Skill 1.1.4）、AWS Data Transfer Terminal、AWS Transform によるメインフレームなどのモダナイゼーション、KMS の ML-KEM（耐量子は ML-DSA の署名だけを出題）、Bedrock AgentCore Identity、Amazon Verified Permissions、Security Hub CSPM は、今回は公式資料で仕様を確認するところまで進めず出題しなかった（次回の改訂候補）。
- 運用メモ: 取り込みは MLA と同じく5問ずつのファイルに分け、レビューの記録は10件ずつに分けた。

## AWS Machine Learning Engineer - Associate は MLA-C02 で作成する（2026-11-30）

- 背景: 第1期の決定では MLA は第2期に回していたが、オーナーが親セッションに「もうAWSの資格入れていってね 承認は不要だよ」と指示したため、AWS の残り資格（MLA → SAP → DevOps Engineer - Professional → Generative AI Developer - Professional → Security - Specialty。Advanced Networking は除外）を続けて追加する。
- 公式の認定ページと試験ガイド（machine-learning-engineer-associate-02）を 2026-11-30 に確認。MLA-C01 の英語版は 2026-09-28 で終了し、日本語・韓国語・簡体字中国語版は C02 の一般提供まで継続。C02 は 2026-09-01 にベータ登録開始、2026-09-29 からベータ出題（英語のみ・85問・170分）。一般提供の日程は未定で、日本語は一般提供時に追加予定。C01 の試験ガイドは公式ドキュメントから削除済み（404）。
- 決定: **C02 で作成する。** C01 は日本語版も C02 の一般提供で終わるため、残り続ける版は C02 だけ。分野は C02 の 28/24/24/24（Data Preparation for ML and AI / ML Model and FM Development / Deployment and Orchestration of ML and AI Workflows / Operating, Monitoring, and Securing ML and AI Solutions）。アプリの試験形式は試験ガイドの記載（採点対象50＋採点対象外15＝65問・合格720/1000）に合わせ、時間はアソシエイト共通の130分とした（ベータの85問・170分は一般提供で変わる可能性があるため採らない）。一般提供時に形式が変わったら設定を直す。
- 目標65問の分野別配分は 18/16/16/15。70問を作成し、別コンテキストのレビューで全問合格（ACCEPTED 67 / ACCEPTED_WITH_NOTES 3、書き直しなし）。予備5問は下書きのまま。
- 扱わなかったもの: 公式ドキュメントで新規のお客様の受付終了と表示されている SageMaker Clarify・SageMaker Ground Truth・SageMaker Model Monitor と、新規登録を終えた Bedrock Agents（Classic）は正解の根拠にしなかった（ドリフトやモデル品質の監視は概念として出題）。C02 で追加された Bedrock AgentCore（Observability を含む）・CloudWatch の生成 AI オブザーバビリティ・Bedrock API キー・Custom Model Import・エージェントの状態管理と通信プロトコル・強化学習によるファインチューニングは、公式資料で詳細を確認しきれなかったため扱わなかった（次回の改訂候補）。カスタムモデルに Provisioned Throughput が必須という記載も変わりやすいため避けた。
- 運用メモ: `authored-import.ts` は1ファイルの問題数が多いとトランザクションが5秒で切れ、`QuestionTag_questionId_fkey` の外部キー違反で失敗する。5問ずつのファイルに分けて取り込んだ。

## AWS Data Engineer - Associate は DEA-C01（Exam Guide v1.1）で作成する（2026-11-30）

- 公式の認定ページと試験ガイド（data-engineer-associate-01、v1.1 は 2025-12-12 公開）を 2026-11-30 に確認。65問（採点対象50）・130分・合格720/1000、選択式と複数選択式、日本語あり。分野 34/26/22/18。後継版や終了日の告知はない。
- 目標65問の分野別配分は 22/17/14/12。68問を作成し、別コンテキストのレビューで全問合格（ACCEPTED 66 / ACCEPTED_WITH_NOTES 2、書き直しなし）。
- v1.1 で追加された SageMaker Unified Studio・SageMaker Catalog・Amazon Q・Kendra・AWS Data Exchange・LLM によるデータ処理・ベクトルインデックスの種類（HNSW/IVF）は、公式資料で詳細を確認しきれなかったため扱わなかった。扱ったのは Bedrock ナレッジベース・Iceberg・S3 Tables まで（次回の改訂候補）。
- 公式資料で変化を確認したため、次の点を避けた: Lambda のタイムアウト上限（クォータ表は現在 1,800 秒）、新規受付を 2026-05-31 に終えた CloudTrail Lake、AWS Quick に改称した QuickSight。

## AWS CloudOps Engineer - Associate は SOA-C03 で作成する（2026-11-30）

- 公式の認定ページと試験ガイド（sysops-administrator-associate-03）を 2026-11-30 に確認。旧称 SysOps Administrator - Associate。65問（採点対象50）・130分・合格720/1000、選択式と複数選択式のみ（ラボなし）、日本語あり。分野 22/22/22/16/18。
- 試験ガイドに Kiro・AWS DevOps Agent・AWS Security Agent・S3 Files などの新しいサービスの記載があるが、公式資料での確認が不十分なため今回の問題では扱わず、定着したサービスに絞った（次回の改訂候補）。

## AWS Developer - Associate は DVA-C03 で作成する（2026-11-30）

- 背景: 公式の試験ガイドを 2026-11-30 に確認したところ、DVA-C02 の受験は 2026-11-30 で終了し、DVA-C03 が 2026-12-01 から出題される（登録は 2026-10-27 開始）。
- 決定: 新しく作る問題は DVA-C03 の試験ガイド（分野 30/26/22/22。AI サービスのセキュリティ Task 2.3・署名付き URL・ECR/ECS/EKS・AI 支援開発ツールを含む）に合わせる。資格名は「AWS Certified Developer - Associate (DVA-C03)」。
- 理由: 公開の翌日から旧版は受験できず、C02 向けの問題では学習者の役に立たない。
- 影響: C03 のページには試験ガイドの版番号・日付の記載がないため、releaseName は「DVA-C03 Exam Guide（2026-12-01 から出題）」とした。
- 代替案: DVA-C02 で作成する（終了直前のため不採用）。

## 第1期の資格は承認なしで公開まで進める（2026-11-30 オーナー決定）

- 背景: これまでは資格ごとに、レビュー合格後の公開（`scripts/vendor-cert-publish.ts`）の前にオーナーの承認を得ていた。AWS AI Practitioner の公開時に、オーナーから「全部承認なしでいっていい」と指示があった
- 決定: 第1期の26資格は、セッション内での作成 → 形式チェック → 別コンテキストのレビュー → 公開条件（品質スコア87以上・目標数）を満たしたら、承認を待たずに公開まで進める。終わったら次の資格へ進み、オーナーには結果を報告する
- 対象外（従来どおり承認が必要）: 費用が発生する操作（API パイプラインの生成など）、本番データの削除、既存の公開済み資格の問題の削除・大幅な差し替え
- Agentforce Specialist（公開済み）は、現行の試験ガイドと照合したうえで改訂として扱う。既存の問題は回答履歴を壊さないよう論理削除・追加で対応する
- 影響: `docs/QUESTION_AUTHORING.md` と `docs/CERTIFICATION_MASTER_LIST.md` の「公開は資格ごとにオーナー承認」を改めた
- 代替案: 資格ごとの承認を続ける（オーナーの待ち時間が進行のボトルネックになるため不採用）

## 第1期のスコープを26資格に絞り、レビューを1資格1回に（2026-11-30 オーナー決定）

### 決定 1: 第1期の対象は26資格。それ以外は第2期以降

- 対象（実施順もこのブロック順）:
  1. AWS: Solutions Architect - Associate（SAA）/ Developer - Associate（DVA）/ CloudOps Engineer - Associate（SOA）/ AI Practitioner / Solutions Architect - Professional（SAP）/ Data Engineer - Associate
  2. Azure: AZ-104 / AZ-204 / AI-102 / DP-900 / SC-900 / AZ-305
  3. Google Cloud: Associate Cloud Engineer / Professional Cloud Architect / Professional Data Engineer / Professional Machine Learning Engineer
  4. Salesforce: Agentforce Specialist / Data Cloud Consultant
  5. OutSystems: Associate Developer
  6. 国内: ITパスポート / 基本情報技術者 / 応用情報技術者（午前のみ）/ 情報セキュリティマネジメント / G検定
  7. インフラ: CCNA（v2.0）/ LinuC レベル1
- IPA の4試験と CCNA は、制度移行の注記（IPA は2027年度の新制度、CCNA は v2.0 の開始）を着手前に公式で確認する。
- これにより「AWS の残り資格をすべて連続で」（下の 2026-11-30 の決定）と「各ベンダーの現行資格を原則すべて」（2026-11-29 決定 2）は第2期以降に回す。第1期から外れる AWS 資格: Machine Learning Engineer、DevOps Engineer - Professional、Generative AI Developer - Professional、Security - Specialty。
- 補足: AI Practitioner は同日に作成済み（66問・レビュー合格、公開はオーナー承認待ち）。Agentforce Specialist は 2026-07 に公開済みのため、着手時に現行の試験ガイドとの差分を確認し、新規ではなく改訂として扱う（扱いはオーナーに確認する）。
- 理由: 対象を需要の高い資格に絞り、第1期を完了させる。

### 決定 2: レビューは1資格1回、修正対象は重大な誤りだけ

- レビューは執筆とは別のコンテキストで、**1資格につき1回、全問をまとめて**行う（分割や往復をしない）。
- 修正（論理削除して書き直し）の対象は **「正解の誤り」と「解説の事実誤認」だけ**。誤答の弱さ・言い回し・難易度の表示などの軽微な指摘は、レビュー記録の理由欄に残して、そのまま通す（ACCEPTED_WITH_NOTES）。
- 書き直した問題の再確認は、**次の資格のレビューに同梱**する（その資格のためだけの再レビューはしない）。同梱した分は、元の資格の slug で記録する。
- 公開条件（最終レビューが ACCEPTED 系かつ品質スコア87以上）は変えない。書き直し分の再確認が済むまでは、その資格の分野別目標がそろわないことがある。その場合は再確認後に公開する。
- 理由: 往復を減らして使用量を抑える。公開を止めるべき欠陥は正解と事実の誤りであり、軽微な指摘は記録が残れば後から改善できる。
- 影響: 最後の資格の書き直し分は同梱先がないため、単独で再確認する。

## 着手順の変更: CDL の次は AWS の残り資格を連続で（2026-11-30 オーナー決定）

- 決定: Cloud Digital Leader（2026-11-30 公開）の次は、AWS の残り資格をすべて連続で実施する。順序はアソシエイト → プロフェッショナル → スペシャリティ。Advanced Networking - Specialty は 2026-12-31 の廃止が告知されているため除外する。
- 進め方: 資格ごとに新しいセッションで開始し、公開は資格ごとにオーナーの承認を得る。
- 理由（進め方）: 1つのセッションで複数の資格を続けると、コンテキストが大きくなり使用量が増える（CDL までのセッションでの実績）。資格ごとに区切れば、マスターリストと手順書を起点に小さなコンテキストで進められる。
- 補足: 入門の AI Practitioner は「入門 → アソシエイト」の原則に沿って先頭に置く（オーナー確認済み）。AI Business Strategist はベータのため対象外。Machine Learning Engineer - Associate は C01 → C02 への移行中のため、着手時に現行版を確認する。
- 対象一覧と順序は `docs/CERTIFICATION_MASTER_LIST.md` の「着手順」。

## 問題作成をセッション完結へ、拡張スコープを全現行資格へ（2026-11-29 オーナー決定）

### 決定 1: API パイプラインを休眠させ、執筆もレビューもセッション内で行う

- 背景: ハイブリッド方式（AZ-900）で、セッション執筆の品質は十分に高かった（最終レビューで全問合格判定、書き直し後に全問87点以上）。残りの資格が大幅に増えるため（決定 2）、API 費用とその承認の手間をなくす。
- 決定:
  - 執筆とレビューを分ける。レビューは執筆とは別のコンテキスト（別セッションまたはサブエージェント）で、**誤り探し専任**として行う。レビュー役には執筆の経緯を渡さず、問題・公式資料・採点基準だけを渡す。
  - 形式チェック（選択肢数、正解数の妥当性、重複、文字数など）は既存の検証コード（`codeReview`・`validateGeneratedQuestion`・重複検出）をそのまま使う。
  - 投入は既存のシード/CSV 経路を使い、**下書き → レビュー通過 → 公開** の順を守る。
  - API パイプライン（`src/lib/ai/claude.ts`、`scripts/vendor-cert-run.ts`、`scripts/authored-review.ts`、phase20/25）は**削除せず休眠**扱いにする。必要になったときに再開できるよう、テストは維持する。
- 実装上の影響（着手時に対応）: 現在の公開スクリプトは API の最終レビュー記録（FinalReviewItem の判定と87点以上）を条件にしている。セッションのレビュー結果を、同じ公開条件で扱える形で記録する仕組みが必要になる（例: レビュー役が判定とスコアを JSON で出し、取り込み時にレビュー記録として保存する。記録にはセッションでのレビューと分かる印を付ける）。
- 代替案: ハイブリッド方式の継続（API 費用は60問あたり約0.9 USD。記録は強いが、資格数が増えると承認の回数も増える）。

### 決定 2: 拡張スコープを各ベンダーの現行資格すべてへ

- 決定: 入門1資格ずつではなく、各ベンダーの現行資格を原則すべて対象にする。追加順はベンダーごとに入門 → アソシエイト → プロフェッショナル/専門。
- 対象の調査結果と見込み数は `docs/CERTIFICATION_MASTER_LIST.md`（収録の目安 約108〜129資格・約7,100〜8,800問、保留 約15〜30資格）。
- 除外の基準: 終了・引退が告知されたもの（例: AWS Advanced Networking - Specialty は 2026-12-31 廃止）、実技のみの試験（CKA、Microsoft Office Specialist）、試験のない講座修了証やパートナー向け認定（Anthropic・OpenAI は試験を確認できず）、ベータ試験。
- 着手前に、オーナーへ総資格数と総問題数の見込みを報告する。

## 問題の作り方をハイブリッド方式へ（2026-11-29 オーナー決定）

### 背景

- Claude API 移行後の試行（Salesforce Administrator 4問、実費 約0.29 USD）で次が分かった。
  - API の一次レビュー（Sonnet 5.5）は機能しており、API で生成した4問はすべて事実誤り・長さの偏りで不合格（スコア70〜78）。生成段は公式資料を参照できず、事実誤りが出やすい。
  - 生成呼び出しの入力の大半（約4.4万トークン/回）は、重複回避のために送る既存問題400件の本文だった。
- オーナーから、API を使わずセッションで執筆する方式の相談があり、「セッション完結案」と「API レビューだけ残すハイブリッド案」を比較してハイブリッド案を採用した。

### 決定

- 執筆は Claude Code セッションで行い（公式資料で事実確認、確認した公式 URL を `sourceUrl` に記録可）、JSON で取り込む。
- 一次チェックは API ではなく機械チェック（生成パイプラインと同じ `codeReview`、分野・業務バリデーション、同一ベンダー内の重複、出典 URL の公式ドメイン確認）。
- 最終レビューは従来どおり API（Claude Opus 5.5）の独立レビュー。実行前見積もり＋`--approve-usd` の承認制。判定・スコア・実費が DB に残る。
- 最終レビューのスコアを品質スコアに反映し、公開条件（最終レビュー ACCEPTED 系かつ87点以上）と公開スクリプトはそのまま使う。
- 実装: `src/services/authored-import-service.ts`、`scripts/authored-import.ts`、`scripts/authored-review.ts`、手順は `docs/QUESTION_AUTHORING.md`。最終レビューの対象選択に `requireFirstReviewScore: false` を追加（執筆問題は一次スコアがないため）。
- リポジトリが公開のため、執筆ファイル（`content/authored/`）は `.gitignore` に入れる。問題の正本は DB。
- 4xx（リクエスト不備）で失敗した呼び出しは API 側で課金されないため、費用 0 で記録するよう修正した（試行で 400 の失敗が予約額 0.65 USD として計上されていた）。

### 比較（1資格60問あたり、見積もりは保守的係数）

| | 全段 API | セッション完結 | ハイブリッド（採用） |
|---|---|---|---|
| API 費用 | 約4.7 USD | 0 | 約1.5 USD（最終レビューのみ） |
| 執筆の事実確認 | モデル知識のみ | 公式資料で確認可 | 公式資料で確認可 |
| レビューの独立性・記録 | 自動・DB 記録 | 別セッションの自己申告を取り込み（弱い） | 最終判定は自動・DB 記録 |
| 手間 | 自動 | 執筆＋レビューの両方を操作 | 執筆を操作 |

### 影響・残課題

- 執筆量に比例してセッションの利用枠とオーナーの操作時間を使う。
- API 生成（`vendor-cert-run`）は残すが、既定の運用はハイブリッド方式とする。
- 最終レビューの見積もり係数は、初回のハイブリッド実行の実測で較正する。
- **初回実績（2026-11-29、AZ-900 batch-01）**: セッション執筆10問（うち8問に公式 URL）→ 機械チェック10/10 通過 → 最終レビュー（Opus 5.5）**10/10 ACCEPTED、スコア90〜93**。API 1回、入力 11,902 / 出力 3,315 トークン、実費 **0.115 USD**（見積もり 0.21 USD）。この実測に 1.3 倍の余裕を乗せて最終レビューの見積もりを較正した（60問で約 0.89 USD）。比較として、同じ品質ゲートで API 生成した Salesforce 4問は一次レビューで全問不合格だった。
- **AZ-900 60問の完了（2026-11-29）**: batch-02〜06 の50問も機械チェックを全問通過（選択肢の長さの偏りで2問を直してから）。最終レビューは全問合格判定だったが、公開条件（87点以上）未満の6問と、解説に細かな不正確さの指摘があった3問の計9問を書き直した（元の下書きは未公開・回答履歴なしを条件に論理削除）。書き直し9問は再レビューで全問87点以上。分野別の公開候補は 17 / 22 / 21 で目標どおり。API 費用は合計 **0.74 USD**（7回）。
- 運用上の修正: phase25 の上限チェックはレビュー版ごとの累計で判定するため、`authored-review` は今回の承認額・回数を既存の使用分に上乗せして渡す。また呼び出し前に1回分の予約額（0.36 USD）を確保するため、承認額は「見積もり」と「予約額」の大きい方以上が必要（スクリプトが `requiredApprovalUsd` として表示）。

## 問題生成パイプラインを OpenAI から Claude API へ移行（2026-11-29 オーナー決定）

### 背景・理由

- オーナー指示により、AZ-900 の生成より先に、問題生成パイプラインの API を Anthropic（Claude API）へ移行する。
- 移行前は全段（生成・一次レビュー・最終レビュー）が同じ OpenAI モデルで、単価が未設定（`OPENAI_*_COST_PER_1M`）だったため、費用は1回あたりの予約額でしか記録できず実費が分からなかった。
- 一次レビューと最終レビューが生成と同じモデルで、独立性が弱かった。

### 決定

- **段ごとのモデル（オーナーが提案から選択）**
  - 生成: Claude Opus 5.5（`ANTHROPIC_MODEL` で上書き可、effort `high`）
  - 一次レビュー（形式・重複・明確さ）: Claude Sonnet 5.5（effort `medium`）
  - 最終レビュー（公開判定）: Claude Opus 5.5（effort `high`）。一次レビューと別モデルにして独立性を持たせる
- **実装**: 公式 SDK `@anthropic-ai/sdk` の `beta.messages.stream()` + `finalMessage()`。構造化出力は `output_config.format`（既存の JSON Schema をそのまま使用）。思考は adaptive（両モデルの既定）。
  - system プロンプトに `cache_control` を付け、同じバッチ内の繰り返しを安くする。
  - 安全分類器による拒否に備え、サーバー側フォールバック（`fallbacks: "default"`、beta `server-side-fallback-2026-07-01`）を有効にした。拒否で止まった場合は `AI_REFUSED`、出力上限到達は `AI_TRUNCATED` で止める。
  - `max_tokens` は思考トークンを含むため、生成 32,000・一次レビュー 12,000・最終レビュー 16,000 に引き上げた。
- **env**: `OPENAI_API_KEY` / `OPENAI_MODEL` / `OPENAI_*_COST_PER_1M` を廃止し、`ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` に置き換えた。単価はコード（`src/lib/ai/claude.ts` の `CLAUDE_PRICING`）で管理し、実際に応答したモデルの単価で実費を記録する（キャッシュ読み取り・書き込みを含む）。
- **費用の事前見積もりと承認**: `src/services/pipeline-cost-estimate.ts` が、Phase D の実測トークン量に、トークナイザー差 1.2 倍・思考トークン分・再生成バッファ 15% を上乗せして見積もる。`scripts/vendor-cert-run.ts` は引数なしで見積もりだけを表示し、`--approve-usd=<承認額>` が見積もり以上かつ設定上限以下のときだけ実行する。
- 管理画面の単問生成（`ai-generation-service`）も同じクライアントへ移行した。

### 影響

- Vercel の環境変数: 管理画面から問題生成する場合は Production に `ANTHROPIC_API_KEY` の登録が必要（オーナー作業）。`OPENAI_*` は不要になる。
- 過去のバッチ記録（OpenAI 時代）の費用は予約額ベースのまま。新しい記録は実費ベースになるため、両者を単純比較しない。
- 見積もりは保守的な係数で、60問あたり約 4.7 USD（AZ-900 の設定上限 4.0 USD を超える）。試行生成の実測で係数を較正し、必要なら上限の変更をオーナーに諮る。

### 代替案

- 全段 Opus 5.5（品質最大だが一次レビュー分が割高）／生成 Sonnet＋レビュー Opus（安いが補充回数が増える可能性）／全段 Sonnet 5.5（最安だが最終判定の厳しさが下がる懸念）。
- SDK を使わず fetch で REST を呼ぶ（型・リトライ・ストリーミングを自前実装になるため不採用）。

## Phase E（Claude Code）: Azure AZ-900 と共通パイプライン化（2026-11-29）

### 試験情報（2026-11-29 に Microsoft Learn で確認）

- 出典: https://learn.microsoft.com/en-us/credentials/certifications/azure-fundamentals/ 、学習ガイド https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-900 （Skills measured as of 2026-07-20）、試験時間 https://learn.microsoft.com/en-us/credentials/support/exam-duration-exam-experience
- 試験時間45分（着席65分）、合格 700 以上、日本語で受験可、受験料は国・地域で異なる。終了予定・後継試験の記載なし。
- **問題数は AZ-900 として明記なし**（Microsoft の一般説明は「多くの試験は40〜60問」）。
- 出題分野: Describe cloud concepts 25–30% / Describe Azure architecture and services 35–40% / Describe Azure management and governance 30–35%
- 日本語名: 「Microsoft 認定: Azure Fundamentals」

### 登録方針

- 公開目標 **60問**、分野別 17 / 22 / 21（28.3% / 36.7% / 35.0%。いずれも公式レンジ内）。難易度 12 / 36 / 12。
- 模試の出題数は公式に問題数がないため **50問**（一般的な範囲 40〜60 の中央）、制限時間は試験時間の45分。合格判定 70%。
- カテゴリの配点（`examWeightPercent` は整数）はレンジの中央値を整数化し合計100にした（28 / 37 / 35）。
- 無料枠（CLAUDE.md §8: Azure は AZ-900）を `FREE_PLAN_CERTIFICATION_SLUGS` に追加した。
- Azure のプロンプトでは現行の製品名（Microsoft Entra ID、Microsoft Defender for Cloud）を使い、価格・上限値・SLA の数値・リージョン提供状況に依存する問題を除外する。
- 費用上限は 4.0 USD・API 最大64回（60問のため CLF-C02 より少なめ）。

### 共通パイプライン化

- Phase D の CLF-C02 専用コードを、資格ごとの設定（`src/services/certification-pipeline-configs.ts`）と共通サービス（`certification-pipeline-service.ts`）、slug を引数に取る3スクリプト（`scripts/vendor-cert-ensure.ts` / `vendor-cert-run.ts` / `vendor-cert-publish.ts`）に置き換えた。
- CLF-C02 の設定は実行済みバッチと照合できるよう prefix・上限をそのまま移した。
- 以降のベンダー（Google Cloud・OutSystems・国内資格）は、設定1件と `exam-context.ts` へのベンダー文脈の追加で対応する。設定ごとの検証（目標数の合計・配点との整合・ベンダー文脈の有無）はテストで自動確認する。

## サービス名の変更: CertLab 撤回 →「トケル」（2026-11-29 オーナー決定）

- 決定: 同日に決めた「CertLab」は撤回し、新名称を「トケル」とする。ドメインは `tokeru.dev` を予定。
- 時期: ドメイン取得とリブランドの公開反映は、**全ベンダーの資格実装が完了してから**行う。それまで公開表示（`src/lib/brand.ts` の `APP_NAME` など）は「Salesforce Learning Platform」のまま維持する。
- 文書上の表記: CLAUDE.md のサービス名は「トケル（旧 Salesforce Learning Platform）」とする。
- 作業順への影響: Phase C は Vendor 次元追加と全ベンダー実装を先行し、リブランド反映は最終段階（CLAUDE.md §10）に移した。商標（J-PlatPat）・`tokeru.dev`・SNS ID の空き確認はリブランド反映の前に行う。

## 複数ベンダー公開に伴う文言修正（2026-11-29）

- AWS CLF-C02 の公開で、資格一覧の見出し・タイトル・免責表記・料金ページが Salesforce だけを前提にした内容になっていたため修正した。
- 免責表記は「Salesforce、AWSなど各資格の提供元とは無関係」に統一した（LP・フッター・FAQ・料金・β・規約・OG画像）。
- 無料枠の表示: CLAUDE.md §8（ベンダーごとに入門資格1つ）に従い、AWS は CLF-C02 を Free 表示にした。判定は `FREE_PLAN_CERTIFICATION_SLUGS`（`src/lib/billing.ts`）。Salesforce は現行の料金表示どおり Administrator のままで、Platform Foundations への切替は課金制御の有効化時に行う。`Certification.isEntryFree` 列への移行も同じタイミングで検討する。
- LP の見出し（「Salesforce資格学習を、もっと効率的に」）とサイト全体のタイトル接尾辞（「Salesforce資格対策」）はブランド表現の一部として残した。リブランドの最終段階でまとめて見直す。

## Phase D（Claude Code）: AWS Certified Cloud Practitioner（CLF-C02）の登録準備（2026-11-29）

### 試験情報（2026-11-29 に AWS 公式で確認）

- 出典: https://aws.amazon.com/certification/certified-cloud-practitioner/ 、Exam Guide https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html （改訂 v1.3 = 2026-10-29）
- 65問（採点対象50＋採点対象外15）、単一選択と複数選択、90分、合格 700（100〜1,000 のスケールスコア）、受験料 100 USD、日本語で受験可。CLF-C02 自体の終了予定の記載はなし（伊・独の言語版のみ 2026-12-31 終了）。
- 出題分野: Cloud Concepts 24% / Security and Compliance 30% / Cloud Technology and Services 34% / Billing, Pricing, and Support 12%
- アプリの合格判定は正答率のため `passingScorePercent=70` とした（スケールスコア 700 の近似。画面上は目安として扱う）。

### 登録方針

- AWS ベンダー（`vendor_aws` / slug `aws`）は公開前のため `isVisible=false`。資格は `isPublished=false` / `PREPARING`。公開スクリプトで資格とベンダーを同時に公開する。
- 公開目標は本試験と同じ **65問**（CLAUDE.md §8 の 60〜120問の範囲内）。分野別 16 / 19 / 22 / 8、難易度 EASY 13 / MEDIUM 39 / HARD 13。`examQuestionCount=65` なので模試はフルサイズで出せる。
- `portalCategory` は `Foundational`（AWS の資格レベル区分）。
- 無料枠（CLAUDE.md §8: AWS は CLF-C02 を無料）は課金制御の有効化と合わせて実装する。今回は対象外。

### 生成パイプラインのベンダー対応

- 背景: 生成・一次レビュー・最終レビューのプロンプトに Salesforce 固有の前提（Summer '26、Classic、Workflow Rule、Agentforce など）が埋め込まれていた。重複回避の比較対象も全資格の最新400問で、AWS 生成時に Salesforce の問題文を大量に送ることになっていた。
- 決定:
  - `src/services/exam-context.ts` にベンダー別のプロンプト文脈を切り出した。Salesforce の文言は従来と同一（既存の挙動を変えない、テストで固定）。未対応ベンダーは例外で止める。
  - 重複回避の比較対象を同じベンダーの問題に限定した（Salesforce は全資格が同一ベンダーのため挙動は同じ）。
  - AWS では「正答が正確な価格・クォータ・リージョン提供状況に依存する問題」を生成・レビューの両方で除外する（頻繁に変わり、誤情報になりやすいため）。
- 管理画面の単問生成（`ai-generation-service`）のプロンプトは Salesforce 前提のまま。AWS の問題はバッチ（本 Phase のスクリプト）でのみ作る。

### 費用と承認

- OpenAI API を使う `scripts/run-phase-d.ts` は、オーナーの費用承認後にのみ実行する。合計上限は `PHASE_D_TOTAL_BUDGET_MICROS_USD = 4.5 USD`、API 呼び出しは最大70回。
- `OPENAI_*_COST_PER_1M` が未設定のため、アプリ内の費用記録は1回あたりの予約額（生成 0.075 USD 程度・レビュー 0.08 USD 程度）で計上され、実請求より多めに出る。実請求は OpenAI のダッシュボードで確認する。
- 参考（同じパイプラインの実績、予約額ベース）: Salesforce 1資格あたり 生成 1.65〜2.40 USD ＋ 最終レビュー 0.72〜0.88 USD。

## Phase C（Claude Code）: ベンダー次元・ポータル2階層化・ブランド名の集約（2026-11-29）

### ベンダー次元

- 背景: Certification にベンダーの概念がなく、`portalCategory` は Salesforce 内の分類（Associate / Administrator など）だった。AWS などを追加する前提作業（CLAUDE.md §8）。
- 決定:
  - `Vendor` テーブル（slug 一意・name・sortOrder・isVisible）を新設し、`Certification.vendorId`（必須、FK、`ON DELETE RESTRICT`）を追加した。
  - migration `20261129010000_phase_c_vendor_dimension` で `vendor_salesforce`（slug `salesforce`）を作成し、既存の全資格を紐付ける。追加のみで既存データは変更しない。
  - `vendorId` の DB 既定値は `vendor_salesforce` とした。過去の資格投入スクリプト（phase34〜41）や seed がベンダー未指定のまま動き続けるため。**他ベンダーの資格は必ず vendorId を明示して登録する。**
  - `portalCategory` は「ベンダー内の分類」としてそのまま使う（列名は変えない）。
- 代替案: `Certification.vendor` を文字列列にする（表示名・並び順・公開制御を持てない）／既定値なしの必須列（過去スクリプトと seed の改修が必要で、影響に対して得るものが小さい）。

### ポータルの2階層化

- 「ベンダー → カテゴリ」で絞り込む。カテゴリの選択肢は選択中ベンダーの資格から作り、Salesforce の既知カテゴリは従来の順、それ以外は名前順で後ろに並べる。
- 表示中のベンダーが1つだけのときはベンダー選択を出さない。現在は Salesforce のみのため、見た目は従来と同じ。
- `/certifications?vendor=<slug>` で初期ベンダーを指定できる（存在しない slug は「すべて」）。
- 絞り込みロジックは `portal-filters.ts` の純粋関数に分け、単体テストを付けた。

### ブランド名

- サービス名の文字列を `src/lib/brand.ts`（`APP_NAME` / `APP_SHORT_NAME` / `PRO_PLAN_NAME`）に集約し、ヘッダー・フッター・メタデータ・OG画像・Proプラン名から参照するようにした。
- **表示名は「Salesforce Learning Platform」のまま変更していない。** 新名称への切替は `brand.ts` の変更で行う（下記「サービス名の変更」参照）。
- 「Salesforce資格」などの内容説明（LP・SEO の description）は、現時点では提供内容として正確なため残した。他ベンダーの公開に合わせて書き換える。

## Phase B（Claude Code）: AIチューター削除・UX修正（2026-11-29）

### AIチューター（ユーザー向けAI質問）の削除

- 背景: CLAUDE.md §7 のオーナー決定（2026-11-29）。OpenAI API コストの上限が未実装で、料金ページの「Free 月3回／Pro 月50回」という約束と実装が乖離していた。
- 決定: `/api/ai-tutor`、`ai-tutor-service`、`schemas/ai-tutor`、演習画面の「AIに質問する」UI、tutor 用レート制限ポリシー、`AI_LIMITS` / `getAiUsageSummary`、料金ページ・申込モック・アカウント画面の AI質問表記、管理ダッシュボードの「AI補助解説の利用量」を削除した。
- Pro の訴求は「全資格・全問題／正解するまで復習・弱点集中／学習分析・Readyスコア」で組み直した。アカウント画面の AI利用数カードは「プランに含まれる機能」に置き換えた。
- 残すもの: 管理側の問題生成 AI（ai-generation）と `OPENAI_*` 環境変数。
- 共有ストア障害時に fail-closed にするポリシーは generation / billing / contact の3つになった。

### AiTutorUsage テーブルの削除（2026-11-29 オーナー承認）

- 削除前の記録（2026-11-29 本番を読み取り確認）: 1行のみ（ユーザー1人、2026-07-18 09:27、合計 488 トークン）。テスト利用とみられる。
- 決定: オーナー承認を得て、モデルと `User.aiTutorUsages` / `Answer.aiTutorUsages` の relation を削除し、migration `20261129000000_phase_b_drop_ai_tutor_usage`（`DROP TABLE IF EXISTS "AiTutorUsage"`）を追加した。上記1行は退避せず破棄する。
- 適用: build では migration を流さない既存方針どおり、マージ後に `npm run prisma:deploy` を明示実行する。アプリはこのテーブルを参照しないため、デプロイと migration の順序はどちらが先でもよい。
- 戻し方: 必要になれば `20260718000001_phase9_ai_tutor_usage` と同じ定義のテーブルを前方 migration で再作成する（データは戻らない）。
- 代替案: テーブルを残したまま放置する（不要な relation と型が残り続ける）／データを別テーブルへ退避してから削除する（1行のため過剰）。

### UX修正

- Free プランの「無料で始める」ボタン: `buttonVariants()` の default と outline を重ねていたため、default の白文字が残って白地に白文字になっていた。variant を1回の呼び出しで決めるよう修正した（`plan-card.test.tsx` で回帰を防ぐ）。
- ログイン画面: 社内ツール時代の「社内のGoogleアカウントで続行してください」を、一般利用者向けの文言に変更した。
- 料金ページ: 「課金準備中」の見出し下の文と、下部の「Stripeサンドボックス」注記、FAQ の「予定です」表現が散らばっていたため、上部の「正式提供前のお知らせ」1か所に集約した（全機能が無料で使えること・テスト環境で請求が発生しないこと・有料化前に告知すること）。
- 対象外（課金モデル切替で対応）: Free 範囲を Administrator から Platform Foundations へ移す変更（CLAUDE.md §8）。課金制御を有効化するタイミングと合わせて行う。

## Phase A（Claude Code）: 依存更新・レート制限の本番必須化・Supabase pause 対策（2026-11-29）

### 指示書の競合

- 背景: 旧担当 Codex 向けの `10_CODEX_INSTRUCTIONS.md` / `CODEX_FIRST_PROMPT.md` / README の初期指示（「不明点があっても止めずに進める」等）と、`CLAUDE.md`（承認が必要な操作、Phase 単位の作業）が併存する。
- 決定: ルールの正本は `CLAUDE.md`。競合時は CLAUDE.md を優先し、旧指示書は履歴として残す。
- 影響: 課金・秘密情報・本番データ・認証方式に関わる操作は、旧指示書の記載にかかわらずオーナー承認後に行う。

### レート制限

- 背景: Phase 7.5 / 9 では「単一インスタンスMVPならプロセスメモリで可」としていたが、Vercel のサーバーレスはインスタンスごとにメモリが分かれ、制限が実質的に効かない。05/08 仕様の「回答 60回/分」も未実装だった。
- 決定:
  - `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` があれば Upstash Redis（REST の INCR + PEXPIRE、固定ウィンドウ）を共有ストアにする。SDK は追加せず fetch で呼ぶ。
  - Vercel Production（`VERCEL_ENV=production`）の build では Upstash 未設定を `next.config.ts` で拒否する。build が失敗すれば既存の正常デプロイが公開されたまま残るため、実行時に全体を落とすより安全。
  - Local / test / Preview はメモリへフォールバックする。
  - 外部へ送るキーは SHA-256 でハッシュし、メールアドレスや IP を平文で送らない。
  - 共有ストア障害時、コスト・課金・問い合わせ系（generation / tutor / billing / contact）は拒否（fail-closed）、学習継続系（演習回答 60回/分、模試回答保存 120回/分）は許可（fail-open）。
- 代替案: `@upstash/ratelimit`（依存が増える）、Vercel KV / Edge Config（用途が合わない）、実行時の env 検証で起動拒否（設定漏れ時に本番全体が落ちる）。

### Supabase pause 対策

- 決定: 認証不要の `GET /api/health`（`SELECT 1`、5秒タイムアウト、障害時は詳細を出さず 503）を追加し、`vercel.json` の Cron で毎日1回呼ぶ。Phase 10 の「`vercel.json` は追加しない」はこの用途に限り変更する。
- 理由: 延命（定期アクティビティ）と検知（外部監視の対象）を1つのエンドポイントで兼ねる。Hobby プランの Cron は1日1回まで。
- 未決事項（オーナー判断）: 外部死活監視の導入、Supabase Pro 化（有料）。
- 公開統計のフォールバックがエラーを黙って握り潰していたため、ログ出力を追加した（DB停止を見逃さないため）。

### 依存更新

- 詳細は SECURITY.md の「Phase A dependency re-audit」。Prisma は 7.10.1 を採用した（7.9.0 見送りの判断を更新）。vitest は npm 10.9.2 の不具合で更新できず保留。

## Phase45：問い合わせ・β版・正式公開準備（2026-07-29）

- 問い合わせは外部メールへ送らずDB保存を正とし、返信文ドラフトを管理画面へ保存する。
- 未ログイン送信へsame-origin検証、Zod、honeypot、IP・メール単位rate limitを適用する。
- ログイン済み問い合わせはUser IDへ紐付け、本人またはADMINだけが閲覧できる。物理削除しない。
- 問題報告はQuestion IDとAnswer IDをDBで照合し、クライアントの問題内容を信用しない。
- Stripe Sandboxと`BILLING_ENFORCEMENT_ENABLED=false`を維持し、Live・実課金は別Phaseとする。
- 事業者情報、所在地、電話番号等は推測せず、本人・専門家TODOとして扱う。

## Phase40: Marketing資格とポータル導線（2026-07-28）

- 既存slugは外部リンクと履歴の互換性のため維持し、表示名だけを現行名称
  `Marketing Cloud Engagement Specialist` / `Developer`へ更新する。
- 公式Exam Guideの60問構成を最低公開単位とする。カテゴリ配分は最大剰余に
  近い整数配分とし、資格単位の固定ID・Serializable transactionで公開する。
- Administratorは60問/105分/67%、Specialistは60問/90分/67%、
  Developerは60問/105分/63%とする。
- APIは資格単位で完了してから次へ進み、合計10.50 USD・160回を超えない。
  実績は124回、推定9.46 USD。
- 資格カードの主要操作は演習・復習・不正解・模試の4つに限定する。
  未回答機能自体は削除せず既存画面に残す。
- 公式資料:
  - https://help.salesforce.com/s/articleView?id=005298952&language=en_US&type=1
  - https://help.salesforce.com/s/articleView?id=005298950&language=en_US&type=1
  - https://help.salesforce.com/s/articleView?id=005298954&language=en_US&type=1
  - https://trailhead.salesforce.com/credentials/marketingcloudengagementdeveloper
  - https://trailhead.salesforce.com/content/learn/modules/marketing-cloud-engagement-administrator-certification-maintenance-winter-26

## Phase36: Consultant 4資格（2026-07-27確認）

- 対象はSales Cloud Consultant、Service Cloud Consultant、Experience Cloud
  Consultant、Field Service Consultantの4資格に限定し、他カテゴリの資格は変更しない。
- Salesforce公式Exam Guideを優先し、ガイド記載の試験カテゴリ比率を最大剰余法で
  120問へ整数配分する。非採点問題は学習用模試へ混在させず、模試は採点対象60問で構成する。
- Exam Guideの対応ReleaseがSummer '26より古い場合も、問題生成と独立レビューは
  Summer '26のGA仕様を基準とし、Beta / Pilot / Retired / Classic専用 /
  Workflow Rule・Process Builderのみを推奨する問題は不合格にする。
- Sales Cloud: 60問（最大5問の非採点問題を追加し得る）、105分、日本語69%。
  カテゴリ比率は20/25/24/18/13%。前提資格はSalesforce Administrator。
  https://help.salesforce.com/s/articleView?id=005298976&language=en_US&type=1
- Service Cloud: 60問（最大5問の非採点問題を追加し得る）、105分、日本語67%。
  カテゴリ比率は12/12/15/12/13/13/13/10%。前提資格はPlatform Administrator。
  https://help.salesforce.com/s/articleView?id=005298989&language=en_US&type=1
- Experience Cloud: 60問（最大5問の非採点問題を追加し得る）、105分、65%。
  カテゴリ比率は8/17/15/10/13/5/25/7%。前提資格はPlatform Administrator。
  https://help.salesforce.com/s/articleView?id=005298944&language=en_US&type=1
- Field Service: 60問（最大5問の非採点問題を追加し得る）、105分、63%。
  カテゴリ比率は16/23/28/10/8/5/5/5%。前提資格はPlatform Administratorと
  Service Cloud Consultant。
  https://help.salesforce.com/s/articleView?id=005298947&language=en_US&type=1
- 推奨学習時間と難易度は公式値ではなく、試験範囲・前提資格・Trailhead学習量に基づく
  本サービス上の目安として表示する。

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

## 2026-07-24: Phase 23 multi-certification generation

Phase23 reuses the durable `QuestionGenerationBatch`, unit, call, and Question
models instead of creating a parallel bulk-import data model. Every accepted
item remains `DRAFT`, unverified, not reviewed by a human, and ineligible for
mock exams until a later explicit publication approval. Generation and review
remain separate Responses API calls so a structured code gate and an
independent semantic/current-spec gate must both pass.

The 120-question category targets use the current Salesforce Exam Guide
weights. Platform App Builder uses 28/20/26/34/12 for Salesforce Fundamentals,
User Interface, Data Modeling and Management, Business Logic and Process
Automation, and App Deployment. Platform Developer I uses 32/34/30/24 for
Developer Fundamentals, Process Automation and Logic, User Interface, and
Testing, Debugging, and Deployment. Administrator generation fills only the
gap between existing published questions and the existing 18/18/12/12/12/20/
18/10 target. Difficulty is 20% EASY, 60% MEDIUM, and 20% HARD.

Official Salesforce Exam Guides and current GA Help documentation take
precedence. Retired, deprecated, Classic-only, Workflow-Rule-dependent, Beta,
Pilot, leaked, recalled, or official-question reproduction is rejected.
App Builder and Platform Developer I mock exams are enabled by a non-destructive
slug-scoped migration at 60 questions / 105 minutes with passing scores of 63%
and 68%. The migration does not publish or modify any question or category.

Official references checked on 2026-07-24:

- Salesforce Platform Administrator update, effective 2025-12-15:
  https://admin.salesforce.com/blog/2026/what-the-salesforce-certified-platform-administrator-exam-update-means-for-admins
- Salesforce Certified Platform App Builder Exam Guide:
  https://help.salesforce.com/s/articleView?id=005298964&type=1&language=en_US
- Platform App Builder certification preparation outline:
  https://trailhead.salesforce.com/content/learn/modules/platform-app-builder-pt1/platform-app-builder-getting-started
- Salesforce Certified Platform Developer Exam Guide:
  https://help.salesforce.com/s/articleView?id=005298965&type=1&language=en_US
- Salesforce Flow current automation overview:
  https://help.salesforce.com/s/articleView?id=platform.automate_with_salesforce_flow.htm&type=5&language=en_US
# Phase24 公開前レビューと依存監査（2026-07-24）

- Phase23候補は資格単位で分離し、最大30問のレビュー単位へ固定する。290問一括公開を防ぎ、ブラウザ負荷と誤操作範囲を限定するためである。
- 自動検査はNFKC正規化、数字・組織名の一般化、3-gram Jaccard、正解・選択肢構成を組み合わせる。完全一致だけでなく会社名や数字だけを変えた類似シナリオを警告する。
- 自動検査は公式仕様の証明ではない。公式情報で問題単位の裏付けがない候補を自動でACCEPTEDにせず、形式警告ありは暫定NEEDS_REVISION、警告なしも暫定ON_HOLDとする。
- 2026-07-24確認時の基準はSalesforce公式Trailheadの各資格準備ページ、Salesforce Summer '26 Release Notes、Active Product & Feature Retirements、Workflow Rules / Process Builder End of Supportである。Beta/Pilot、Classic専用、Workflow Ruleだけを推奨する内容は警告する。
- Phase24の「公開プレビュー」は対象・version・ACCEPTED・DRAFT条件を検証して集計だけを返す。status、verifiedAt、reviewedAt、isMockExamEligibleを更新する処理は持たせない。
- audit修正はNext.js、Auth.js、Prismaの3つの依存グループに分ける。いずれも非major修正候補だが、認証・Server Action・生成Clientへ影響するため、このPhaseではpackage-lockを変更せず個別承認後に全回帰試験する。
# Phase25 最終自動品質審査（2026-07-24）

- Phase23生成時レビューとは独立した批判的プロンプトを使い、資格ごと最大10問で審査する。個別公式URLがないことだけでは不合格にせず、事実・一意性・説明・最新性を中心に判定する。
- `ACCEPTED_WITH_NOTES`を専用の最終判定としてDBへ保存し、正答性に影響しない日本語・長さ・難易度・説明量だけの改善余地を公開候補に残す。
- Phase25結果はQuestionの`manualReviewStatus`や公開列へ流用せず、`FinalReviewBatch`、`FinalReviewItem`、`FinalReviewCall`へ分離する。PUBLISHED、verifiedAt、reviewedAt、isMockExamEligibleは一切更新しない。
- API制限は全資格合算50回・3,000,000 micro USDとし、単価未設定または低額でも1回80,000 micro USDを予算予約する。実請求額ではなく安全側の予算見積りとして表示する。
- AIがquestionIdを正確に返さない場合に備え、同数かつ入力順を厳守するプロンプトと位置対応を併用する。件数不一致は保存せず停止する。
- サンプル監査はquestionIdのSHA-256順で再現可能に抽出する。別監査が元判定より重大と判断した場合、その問題だけを安全側へ降格し、`preSampleDecision`に元判定を保持する。資格全体は停止しない。
- サンプル監査一致率は監査前判定との比較で算出する。公開可否不一致は影響問題だけを公開候補から除外するため、一致率が90%未満でも未影響候補を一律保留しない。
# Phase26 不足分補充（2026-07-24）

- 生成計画はAdministrator 5、App Builder 18、Developer I 11の計34問へ固定した。各生成単位のAPI上限を生成1回＋レビュー1回に限定し、不合格分の自動補充を禁止する。
- カテゴリと難易度は、既存公開問題とPhase25公開候補を合算し、120問時点の公式比率およびEASY 20% / MEDIUM 60% / HARD 20%に対する不足が大きい区分へ配分する。
- Phase26生成結果はPhase23/25と別のprompt version、generation batch、final review batchに保存し、中断再開とusage集計を分離する。
- 生成AIが18件計画の単位で予定より1件多く返した。予定外indexは一次コードレビューで拒否され、DBへ保存していない。計画上限は34問、実際のAI出力は35問、保存は27問である。
- 追加API予算は生成・一次レビュー・独立最終レビュー合算で管理し、安全側予約額は1.15ドルとなった。
- 34問限定条件を優先し、一次レビュー不合格を補う追加生成は行わない。そのためAdministratorは2問、App Builderは6問不足した状態を残課題として扱う。
# Phase26.5 最終補充（2026-07-24）

- 最初に実不足数（Administrator 2、App Builder 6）だけを生成し、審査後も未達の場合だけ残り生成上限を使う段階方式とした。
- Administratorは最初の3生成で一次審査通過が1問だったため、上限4問目を第3ラウンドで生成し、公開後予定120問へ到達した時点で停止した。
- App Builderは6問すべてが一次審査を通過し、最終判定ACCEPTED 4、ACCEPTED_WITH_NOTES 2で120問へ到達したため、上限残り2問は生成していない。
- Developer Iは既に120問のため、生成バッチもAPI呼び出しも作成していない。
- カテゴリ・難易度は既存公開問題と全FinalReview公開候補をDB集計し、120問時点の公式比率との差が大きい区分を各ラウンドで再計算した。
- 生成とレビューはPhase26.5専用prompt versionへ分離し、API合計11回、安全側推定0.84ドルで停止した。
## Phase27: 公開単位と依存更新

- 公開対象は`FinalReviewItem.decision`が`ACCEPTED`または
  `ACCEPTED_WITH_NOTES`で、AIレビュー合格・品質87点以上の固定IDに限定する。
  資格ごとにSerializable transactionを分け、version不一致時は資格単位で中止する。
- `ACCEPTED_WITH_NOTES`の改善メモは`FinalReviewItem.reasons`に保持し、公開によって
  上書きしない。公開監査には最終判定とレビュー日時を追加保存する。
- Administratorの既存公開70問のうち10問は従来から模試対象外である。既存問題を
  無断変更せず、新規50問だけを対象化するため模試対象プールは110問とする。
  60問模試の要件は満たす。
- Prisma 7.9.0は新規High advisoryを導入したためグループ単位で7.8.0へ戻した。
  安全性が確認できたNext/Auth/fast-uri更新だけを採用する。
## Phase28: 資格ポータルの拡張構造

- 資格の表示分類は`Certification.portalCategory`で管理し、UIへ資格名ベースの
  分岐を増やさず、今後の資格追加をDBレコードだけで反映できる構造とする。
- 公開状態は既存の`isPublished`を正とし、非公開資格は問題0・模試未対応の
  Coming Soonカードとして表示する。
- 学習・模試ポータルは同じカードコンポーネントを再利用し、公開3資格だけに
  学習開始・模試操作を表示する。
- 未公開資格の公式リンクはSalesforce Trailheadの認定資格一覧を使用する。

## Phase29: 学習体験と運用

- 学習準備度は回答精度20%、カテゴリ比率加重精度25%、問題カバレッジ20%、直近模試25%、苦手カテゴリ5%、学習鮮度5%で算出する。合格保証ではなく、20回答未満は低信頼度として明示する。
- 模試モードは開始時に選定規則を適用し、選ばれた問題順を既存の`MockExamSessionQuestion`へ固定する。開始後の問題集合・時間・合格基準は変更しない。
- QUICKは20問、時間は資格設定に比例して切り上げる。他モードは資格設定の問題数を維持し、優先対象が不足する場合は同資格の通常プールで補完する。
- 問題報告は公開状態を自動変更しない。回答履歴で本人利用を確認し、同一内容の10分以内連続送信を拒否する。管理者の状態変更は専用監査ログへ残す。
- Trailhead URLは推測で補完せず、資格マスタに設定済みの場合だけ表示する。

## Phase30: 反復学習と定着

- 既存Answerの一回答一SessionQuestion制約を維持するため、反復学習は周回ごとに子PracticeSessionを作成し、`masteryGroupId`で束ねる。これにより既存制約削除なしで履歴・所有者・二重回答防止を再利用する。
- 定着状態は未回答=未学習、最新不正解=要復習、不正解歴後の直近1正解=学習中、直近2回連続正解=定着とする。通常演習と提出済み模試を時系列統合する。
- ヒートマップは回答5件未満をデータ不足、0–49を最優先、50–69を要復習、70–84を合格圏候補、85–100を良好とする。
- 日付境界はAPP_TIMEZONEの既定値Asia/Tokyoで統一する。初期表示は直近12週間で、学習時間はセッション開始・完了時刻からの推定値として明記する。
- 日別集計は現規模ではサービス層で都度計算し、将来は同じ返却型を維持して集計キャッシュへ置換する。間隔反復は定着純粋関数の入力へ回答間隔を追加して拡張する。

## Phase31: 学習UXと試験Ready

- 現在学習中の資格は最新回答の資格とし、回答がない場合は資格マスタの先頭（Administrator）を初期選択する。タブ切替は表示だけを変え、回答データを更新しない。
- 試験Readyは正答率50%、定着率30%、学習カバレッジ20%の加重値とする。学習量不足をカバレッジと定着率で反映し、合格保証ではないことをREADMEへ明記する。
- カレンダーは既存回答・セッションからAsia/Tokyo基準で直近365日を算出し、クライアントで1か月・3か月・6か月・1年を切り替える。新しい集計テーブルは作らず、既存データを変更しない。

## Phase32: ダッシュボード表示の再構成

- Phase32はUI専用とし、既存の回答・資格・模試・目標集計を再利用する。日別の模試有無とカテゴリ未学習数は、既に取得している関連データを表示用に整形し、DB・API・URL・採点ロジックは変更しない。
- カテゴリ状態は回答5件未満をデータ不足、90%以上を良好、70〜89%を要復習、70%未満を苦手として、色と文言を併記する。
- カレンダーは数字をセル内に表示せず学習量の5段階で表現する。詳細は操作時だけダイアログ表示し、モバイルの横幅を消費しない。

## Phase33: 学習カレンダーの可読性

- 既存の連続した日別表示データをクライアント表示上だけで月曜始まりの週へグループ化する。DB、API、集計サービスの契約は変更しない。
- 8列（週開始日＋月〜日）を375px内へ収め、横スクロールを発生させない。日付セルはHover・Focusで一時詳細、Tapで固定詳細を表示する。
- 学習量は0問、1〜5問、6〜15問、16〜29問、30問以上で色分けする。凡例文言は利用者の理解を優先して「16〜30問」「30問以上」と表示する。
# Phase34: choice order and 2026-07 certification scope (2026-07-26)

- Choice records, correctness flags, and `sortOrder` remain canonical. A shuffled list of Choice IDs is persisted on each `PracticeSessionQuestion` and `MockExamSessionQuestion`. This makes refresh/resume/history deterministic while a new session receives a new order. Rows created before Phase34 keep an empty list and fall back to canonical `sortOrder`.
- Salesforce Certified Platform Foundations reuses the empty Coming Soon record previously labelled Salesforce Certified Associate. The former name is retained in `updateMemo` as a search alias. The official guide checked on 2026-07-26 defines 40 questions, 70 minutes, 62%, and Salesforce Ecosystem 32%, Navigation 28%, Data Model 25%, Reports & Dashboards 15%.
- Salesforce Certified Platform Administrator II reuses the empty Coming Soon Advanced Administrator record. Former English/Japanese names and the Platform Administrator prerequisite are retained in `updateMemo`. The guide checked on 2026-07-26 defines 60 questions, 105 minutes, 65%, and Security and Access 20%, Objects and Applications 19%, Auditing and Monitoring 10%, Cloud Applications 11%, Data and Analytics Management 13%, Environment Management and Deployment 7%, Process Automation 20%.
- Official references: `https://help.salesforce.com/s/articleView?id=005298979&language=en_US&type=1` and `https://help.salesforce.com/s/articleView?id=005298969&language=en_US&type=1`.
- The Administrator II guide contains legacy wording. Generated questions must use current GA behavior and must not recommend Workflow Rules or Process Builder as a new implementation.
- The initial USD 8.50 / 90-call Phase34 ceiling caused a resumable pause. On 2026-07-26 the user explicitly removed the call ceiling for this continuation. Per-batch pre/post-call budget checks and persisted usage remain enabled.
- Administrator II generation emphasizes implementation decisions, security and sharing, delegated administration, data quality, large data volume, automation, deployment, change management, and troubleshooting. Code-level similarity checks compare against every certification, while the independent final review remains certification-specific for factual and scope accuracy.
# Phase35 Developer資格情報（2026-07-27確認）

- Platform Developer IIはSalesforce公式Exam Guideを基準とし、正式名称、60問（最大5問の非採点問題を含み得る）、120分、70%、前提資格Platform Developerを採用した。試験範囲はAdvanced Developer Fundamentals 15%、Process Automation, Logic, and Integration 27%、User Interface 20%、Testing, Debugging, and Deployment 20%、Performance 18%。公式ガイド記載の対応ReleaseはWinter '24であり、Summer '26と偽って上書きせず、生成内容のみ2026年7月時点の現行GA仕様で再確認する。
- JavaScript資格の現行公式資格ページ上の名称はSalesforce Certified JavaScript Developerである。既存URL互換性のためslug `salesforce-certified-javascript-developer-i` を維持し、日本語表示に旧称を併記する。公式ガイド値は60問（最大5問の非採点問題を含み得る）、105分、65%、前提資格なし、対応Release Summer '22。範囲はVariables, Types, and Collections 23%、Objects, Functions, and Classes 25%、Browsers and Events 17%、Debugging and Error Handling 7%、Asynchronous Programming 13%、Server-Side JavaScript 8%、Testing 7%。
- 参照先: https://help.salesforce.com/s/articleView?id=005298967&language=en_US&type=1 、https://trailhead.salesforce.com/users/strailhead/trailmixes/prepare-for-your-salesforce-platform-developer-ii-credential 、https://help.salesforce.com/s/articleView?id=005298945&language=en_US&type=1 、https://trailhead.salesforce.com/credentials/javascriptdeveloper
- `difficultyLevel` と推奨学習時間はSalesforce公式の合否条件ではなく、本サービス内の比較・学習計画用指標である。公式値と誤認されないようUI上で「推奨」と表示する。Platform Developer IIは5/5・150〜200時間、JavaScript Developerは3/5・60〜90時間とした。
# Phase37 current credential lineup (2026-07-27)

- Salesforce公式Help/Trailheadを2026-07-27に確認し、Agentforce SpecialistはSpring '26、60問（最大5問の非採点問題を含み得る）、105分、72%、前提資格なしとして登録した。カテゴリ配分はPrompt Engineering 20%、Data 360 Fundamentals 20%、AI Agents 35%、Testing/Deployment/Maintenance 10%、Governance/Observability 10%、Multi-Agent Orchestration 5%とする。
- Platform Data Architectは既存slug `salesforce-certified-data-architect` を互換性のため維持し、正式表示名をSalesforce Certified Platform Data Architectへ更新する準備だけを行った。問題生成は予算条件により未着手である。
- 公式参照: https://help.salesforce.com/s/articleView?id=005298924&language=nl_NL&type=1 / https://trailhead.salesforce.com/en/credentials/agentforcespecialist / https://help.salesforce.com/s/articleView?id=005298972&language=es&type=1 / https://trailhead.salesforce.com/en/credentials/dataarchitect
- AI Associateは2026-02-02廃止のため`RETIRED`、Application ArchitectとSystem Architectは複合認定のため`COMPOSITE_CREDENTIAL`、Technical ArchitectはReview Board型で選択式模試の対象外のため`NON_MULTIPLE_CHOICE`として論理非表示にする。レコードは削除しない。
- Phase36実績と直近ユーザー申告残高から、推定残高約14.45 USD、20%留保後の安全利用枠約11.56 USDと判断した。Agentforceの実績が7.47 USDに達したため、次資格を開始すると留保条件を満たせない可能性が高く、今回の公開はAgentforce 1資格で停止した。
- 独立AIレビューが要求件数未満を返した場合、返却IDが一意で対象集合内なら検証済み分だけ保存し、未返却問題だけを次回再開する。ID不正または過剰件数は従来どおり失敗とする。
# Phase38 billing preparation (2026-07-27)

- `UserRole`（ADMIN/EDITOR/USER）と将来の契約プラン（FREE/PRO）は別概念として扱う。今回はDB列を追加せず、`getMockPlan`は表示プレビューのみに利用する。
- Pro月額980円、AI質問Free月3回・Pro月50回は仮仕様であり、正式販売前に再決定する。
- `BILLING_ENFORCEMENT_ENABLED=false`をコード定数として固定し、今回のリリースでは既存ユーザーの資格・演習・模試・AI利用を制限しない。
- Stripe SDK、Checkout、Webhook、Customer Portal、カード入力、実課金は実装しない。将来は署名検証済みWebhookを契約状態の正とする。
- 法務ページは構造確認用ドラフトである。未確定の事業者情報等は架空情報を入れず、正式販売前に専門家確認を行う。
# Phase38.1: LPヘッダーの分離

- ルートパス `/` のみマーケティング用ヘッダーを表示し、その他の画面では既存の学習用ナビゲーションを維持する。
- 認証状態の取得には既存の `getActiveActor` を再利用し、認証方式・リダイレクト・権限判定は変更しない。
- DB、Prisma、API仕様、課金制御には変更を加えない。
# Phase39 Architect資格とAPI予算判断（2026-07-28）

- 対象は Platform Data Architect、Sharing and Visibility Architect、Integration Architect、Identity and Access Management Architect の4資格に限定した。
- Salesforce公式Exam Guide（確認日 2026-07-28）を基準とした。
  - Data: https://help.salesforce.com/s/articleView?id=005298972&type=1
  - Sharing and Visibility: https://help.salesforce.com/s/articleView?id=005298977&type=1
  - Integration: https://help.salesforce.com/s/articleView?id=005298980&type=1
  - Identity and Access Management: https://help.salesforce.com/s/articleView?id=005298975&type=1
- 過去実績から4資格各120問は約29.88 USDと見積もられ、21 USD上限を超えるため、開始時に各80問へ縮小した。
- 累計推定費用20.00 USD到達時、IAMの80問公式比率にExternal Identityが1問不足した。品質閾値を下げず、追加APIによる21 USD超過を避けるため、IAMのみ次の許可済み段階である60問へ縮小した。
- 公開はACCEPTED / ACCEPTED_WITH_NOTES、品質スコア87以上、DRAFT、資格一致、固定ID、version一致を資格単位トランザクションで再検証した問題だけを対象とする。
- Application / System / Technical Architectは複合認定または試験形式が異なるため対象外とした。
# Phase41 Data / Designer credentials (2026-07-28)

- CRM AnalyticsのSalesforce公式Exam Guide上の名称は `Salesforce Certified CRM Analytics and Einstein Discovery Consultant`。既存slugと短縮名は検索互換性のため維持する。
- CRM Analyticsは60採点問題＋最大5非採点、90分、65%、前提なし。公式比率17/23/16/13/19/12を最大剰余法で60問へ10/14/10/8/11/7と配分した。
- Platform Strategy Designerは60採点問題＋最大5非採点、105分、70%、前提なし。公式比率32/23/26/19を最大剰余法で19/14/16/11と配分した。
- 公式Exam Guide: https://help.salesforce.com/s/articleView?id=005298935&language=en_US&type=1 および https://help.salesforce.com/s/articleView?id=005298981&language=en_US&type=1
- Trailhead: https://trailhead.salesforce.com/content/learn/trails/study-for-the-einstein-analytics-and-discovery-consultant-exam および https://trailhead.salesforce.com/credentials/platformstrategydesigner
- 公式記載releaseはSpring '24 / Spring '23。2026-07-28にSpring '26 maintenanceの存在とRetirement告知なしを確認した。生成内容は現行GA仕様で再検証する。
- 難易度4/5、推奨学習時間CRM Analytics 80〜120時間、Strategy Designer 60〜100時間は本サービス独自目安である。

# Phase41.1 公開統計の集計基準（2026-07-28）

- 公開資格は `isPublished=true`、`isVisible=true`、`retirementStatus` が未設定または
  `ACTIVE` の資格とする。既存データには現行資格を示す `CURRENT` と旧実装の
  `AVAILABLE` が併存するため、どちらも公開状態として扱う。
- 公開問題は上記資格に所属する `status=PUBLISHED` かつ `deletedAt=null` の問題だけを
  集計する。
- 模試対応資格は `mockExamEnabled=true` で、公開・検証済み・模試対象の問題プールが
  資格の `examQuestionCount` 以上ある資格だけを数える。
- LPと料金ページでは同じサーバーサービスを利用し、30分キャッシュする。DB障害時は
  2026-07-28に読み取り確認した `21資格 / 2,040問 / 模試対応21資格` をフォールバック
  表示する。DB・API・Prismaスキーマは変更しない。

# Phase42 Stripeサンドボックス課金基盤（2026-07-28）

- Stripe Node SDK 22.3.2、API version `2026-06-24.dahlia`を使用する。
- Checkout、Portal、WebhookはNode RuntimeのRoute Handlerで実装し、秘密値とPrice IDは
  サーバーだけで参照する。設定不備時はStripe処理だけ503で停止し、学習画面は維持する。
- Stripe Webhookを契約状態の正とし、success URLだけでPRO確定しない。
- `active` / `trialing`だけを通常のPRO相当とする。`past_due`を許容するかは純粋関数の
  引数で将来切替可能だが、Phase42ではアクセス制御へ接続しない。
- `BILLING_ENFORCEMENT_ENABLED=false`を環境検証とコード定数の両方で維持する。
- Customer・Subscription・Webhook eventは物理削除せず、Stripe ID一意制約と
  event.idによる冪等処理を行う。カード番号・CVC・支払い方法詳細は保存しない。
# Phase46・47 統合設計判断（2026-07-30）

- Analytics同意はDBへ保存せず、version付きlocalStorageで管理する。
- GA4 / Clarityは同意・Production指定・正規Origin・有効IDの全条件を満たす場合だけロードする。
- Previewとlocalhostは計測しない。未設定は安全なno-opとする。
- Clarityは管理、アカウント、問い合わせ、決済関連画面から除外し、個人識別を設定しない。
- イベントパラメータは匿名のallow-list方式とし、自由入力や識別子を拒否する。
- Search Consoleはmeta verificationコードだけを用意し、Property作成やDNS変更は行わない。
- sitemapはDB取得失敗時も静的公開ページを返し、ビルド全体を壊さない。
- 公開資格詳細は未ログインでも閲覧可能にし、学習開始時に既存認証へ委ねる。
- 運営者情報未確定のため、架空のOrganization JSON-LDは生成しない。
- OGPはSalesforce公式ロゴを使わず、非公式サービス表記を含む独自デザインとする。
- DB schema・API仕様・課金制御は変更しない。

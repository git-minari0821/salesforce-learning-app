/**
 * Salesforce 以外のベンダー資格を「登録 → 生成 → AIレビュー → 公開」する共通パイプラインの設定。
 * 1資格 = 1エントリ。試験情報は公式ページで確認した日付とともに記録する（DECISIONS.md 参照）。
 *
 * 使い方（いずれも slug を指定）:
 *   npx tsx scripts/vendor-cert-ensure.ts <slug>           登録（OpenAI なし・非公開）
 *   npx tsx scripts/vendor-cert-run.ts <slug>              生成＋レビュー（課金あり・要承認）
 *   npx tsx scripts/vendor-cert-run.ts <slug> supplement N 不足分の補充（課金あり）
 *   npx tsx scripts/vendor-cert-publish.ts <slug>          公開（要承認）
 */

type Difficulty = "EASY" | "MEDIUM" | "HARD";

export type CertificationPipelineConfig = {
  vendor: { id: string; slug: string; name: string; sortOrder: number };
  outlineVerifiedAt: Date;
  certification: {
    slug: string;
    name: string;
    japaneseName: string;
    portalCategory: string;
    description: string;
    examDurationMinutes: number;
    /** 模試の出題数。公開目標以下にする。 */
    examQuestionCount: number;
    passingScorePercent: number;
    difficultyLevel: number;
    recommendedStudyHoursMin: number;
    recommendedStudyHoursMax: number;
    prerequisiteText: string;
    releaseName: string;
    officialUrl: string;
    updateMemo: string;
    sortOrder: number;
    /** [slug, 公式名, 配点%]。配点がレンジの場合は中央値を整数化し、合計100にする。 */
    categories: readonly (readonly [string, string, number])[];
  };
  generationPrefix: string;
  reviewVersion: string;
  /** 公開目標（CLAUDE.md §8: 60〜120問）。 */
  target: number;
  categoryTargets: readonly (readonly [string, number])[];
  difficulties: readonly (readonly [Difficulty, number])[];
  /** 生成＋レビュー＋補充の合計上限（USD マイクロ単位）。 */
  totalBudgetMicrosUsd: number;
  maxApiCalls: number;
  initialGeneration: { maxApiCalls: number; budgetMicrosUsd: number };
};

const VERIFIED_2026_11_29 = new Date("2026-11-29T00:00:00.000Z");

/** Phase D（2026-11-29 公開済み）。prefix は実行済みバッチと一致させるため変更しない。 */
const awsCloudPractitioner: CertificationPipelineConfig = {
  vendor: { id: "vendor_aws", slug: "aws", name: "AWS", sortOrder: 20 },
  outlineVerifiedAt: VERIFIED_2026_11_29,
  certification: {
    slug: "aws-certified-cloud-practitioner",
    name: "AWS Certified Cloud Practitioner (CLF-C02)",
    japaneseName: "AWS 認定 クラウドプラクティショナー（CLF-C02）",
    portalCategory: "Foundational",
    description:
      "AWSクラウドの基本概念、セキュリティとコンプライアンス、主要サービス、料金とサポートを学ぶ入門資格のコース",
    examDurationMinutes: 90,
    examQuestionCount: 65,
    // 公式はスケールスコア 700/1000。アプリの模試は正答率で判定するため 70%。
    passingScorePercent: 70,
    difficultyLevel: 1,
    recommendedStudyHoursMin: 20,
    recommendedStudyHoursMax: 40,
    prerequisiteText:
      "なし（公式の目安は最大6か月程度のAWSクラウド利用経験。必須ではない）",
    releaseName: "CLF-C02 Exam Guide v1.3（2026-10-29）",
    officialUrl:
      "https://aws.amazon.com/certification/certified-cloud-practitioner/",
    updateMemo:
      "AWS公式の認定ページとExam Guide（https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html）を2026-11-29に確認。本試験は65問（採点対象50＋採点対象外15）・90分・合格700/1000。",
    sortOrder: 10,
    categories: [
      ["cloud-concepts", "Cloud Concepts", 24],
      ["security-compliance", "Security and Compliance", 30],
      ["cloud-technology-services", "Cloud Technology and Services", 34],
      ["billing-pricing-support", "Billing, Pricing, and Support", 12],
    ],
  },
  generationPrefix: "phase-d-aws-clf-c02-v1",
  reviewVersion: "phase-d-final-review-aws-v1",
  target: 65,
  categoryTargets: [
    ["cloud-concepts", 16],
    ["security-compliance", 19],
    ["cloud-technology-services", 22],
    ["billing-pricing-support", 8],
  ],
  difficulties: [
    ["EASY", 13],
    ["MEDIUM", 39],
    ["HARD", 13],
  ],
  totalBudgetMicrosUsd: 4_500_000,
  maxApiCalls: 70,
  initialGeneration: { maxApiCalls: 34, budgetMicrosUsd: 2_600_000 },
};

/**
 * Azure AZ-900（2026-11-29 に Microsoft Learn で確認。Skills measured as of 2026-07-20）。
 * 試験時間45分・合格700。問題数は公式に明記なし（Microsoft の一般説明は40〜60問）。
 * 配点レンジ: クラウドの概念 25–30% / アーキテクチャとサービス 35–40% / 管理とガバナンス 30–35%。
 */
const azureFundamentals: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_azure",
    slug: "azure",
    name: "Microsoft Azure",
    sortOrder: 30,
  },
  outlineVerifiedAt: VERIFIED_2026_11_29,
  certification: {
    slug: "microsoft-azure-fundamentals",
    name: "Microsoft Certified: Azure Fundamentals (AZ-900)",
    japaneseName: "Microsoft 認定: Azure Fundamentals（AZ-900）",
    portalCategory: "Fundamentals",
    description:
      "クラウドの概念、Azureのアーキテクチャと主要サービス、管理とガバナンスを学ぶ入門資格のコース",
    examDurationMinutes: 45,
    // 公式の問題数は非公表。アプリの模試は一般的な範囲（40〜60問）の中央の50問とする。
    examQuestionCount: 50,
    passingScorePercent: 70,
    difficultyLevel: 1,
    recommendedStudyHoursMin: 15,
    recommendedStudyHoursMax: 30,
    prerequisiteText: "なし（クラウドとAzureの基礎知識を示す入門資格）",
    releaseName: "Skills measured as of 2026-07-20",
    officialUrl:
      "https://learn.microsoft.com/ja-jp/credentials/certifications/azure-fundamentals/",
    updateMemo:
      "Microsoft Learn の認定ページと学習ガイド（https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-900、Skills measured as of 2026-07-20）を2026-11-29に確認。試験時間45分・合格700。問題数は公式に明記なし。",
    sortOrder: 10,
    categories: [
      ["cloud-concepts", "Describe cloud concepts", 28],
      [
        "azure-architecture-services",
        "Describe Azure architecture and services",
        37,
      ],
      [
        "azure-management-governance",
        "Describe Azure management and governance",
        35,
      ],
    ],
  },
  generationPrefix: "phase-e-azure-az-900-v1",
  reviewVersion: "phase-e-final-review-azure-v1",
  target: 60,
  // 各分野の比率が公式レンジ内に収まる配分（28.3% / 36.7% / 35.0%）。
  categoryTargets: [
    ["cloud-concepts", 17],
    ["azure-architecture-services", 22],
    ["azure-management-governance", 21],
  ],
  difficulties: [
    ["EASY", 12],
    ["MEDIUM", 36],
    ["HARD", 12],
  ],
  totalBudgetMicrosUsd: 4_000_000,
  maxApiCalls: 64,
  initialGeneration: { maxApiCalls: 32, budgetMicrosUsd: 2_400_000 },
};

/**
 * Google Cloud Digital Leader（2026-11-29 に公式ページと試験ガイド〔2026-08-12 公開〕で確認）。
 * 90分・50〜60問（多肢選択・複数選択）・日本語あり・99 USD・前提条件なし。合格点は非公表。
 * 配点: 1 デジタル変革 ~18% / 2 データ変革 ~18% / 3 AI によるイノベーション ~18% /
 *       4 インフラとアプリのモダナイズ ~18% / 5 信頼とセキュリティ ~18% / 6 運用によるスケール ~10%
 * 問題はセッション完結方式で作る。reviewVersion をセッションレビューに向け、公開スクリプトをそのまま使う。
 */
const googleCloudDigitalLeader: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_google_cloud",
    slug: "google-cloud",
    name: "Google Cloud",
    sortOrder: 40,
  },
  outlineVerifiedAt: VERIFIED_2026_11_29,
  certification: {
    slug: "google-cloud-digital-leader",
    name: "Google Cloud Certified Cloud Digital Leader",
    japaneseName: "Google Cloud 認定 Cloud Digital Leader",
    portalCategory: "Foundational",
    description:
      "クラウドとデジタル変革、データ、AI、インフラのモダナイズ、セキュリティ、運用を、Google Cloud のプロダクトと結び付けて学ぶ入門資格のコース",
    examDurationMinutes: 90,
    // 公式は50〜60問。アプリの模試は中央の55問とする。
    examQuestionCount: 55,
    // 合格点は非公表のため、アプリの判定の目安として70%。
    passingScorePercent: 70,
    difficultyLevel: 1,
    recommendedStudyHoursMin: 15,
    recommendedStudyHoursMax: 30,
    prerequisiteText: "なし（技術者と協働した経験があると望ましい）",
    releaseName: "Exam guide（2026-08-12 公開）",
    officialUrl:
      "https://cloud.google.com/learn/certification/cloud-digital-leader",
    updateMemo:
      "Google Cloud 公式の認定ページと試験ガイド（2026-08-12 公開）を2026-11-29に確認。90分・50〜60問・日本語あり。合格点は非公表。",
    sortOrder: 10,
    categories: [
      [
        "digital-transformation",
        "Digital Transformation with Google Cloud",
        18,
      ],
      [
        "data-transformation",
        "Exploring Data Transformation with Google Cloud",
        18,
      ],
      [
        "ai-innovation",
        "Innovating with Google Cloud Artificial Intelligence",
        18,
      ],
      [
        "infrastructure-modernization",
        "Modernize Infrastructure and Applications with Google Cloud",
        18,
      ],
      ["trust-security", "Trust and Security with Google Cloud", 18],
      ["scaling-operations", "Scaling with Google Cloud Operations", 10],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-gcp-cdl-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  categoryTargets: [
    ["digital-transformation", 11],
    ["data-transformation", 11],
    ["ai-innovation", 11],
    ["infrastructure-modernization", 11],
    ["trust-security", 10],
    ["scaling-operations", 6],
  ],
  difficulties: [
    ["EASY", 12],
    ["MEDIUM", 36],
    ["HARD", 12],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

/**
 * Google Cloud Associate Cloud Engineer。2026-12-01 に公式の認定ページと試験ガイドで確認。
 * 2時間・50〜60問（単一選択・複数選択）・日本語あり・125 USD・有効期間3年。合格点は非公表。
 * 分野 ~20 / ~30 / ~30 / ~20%。新版・後継の告知なし（短縮版の更新試験 20問・1時間が別にある）。
 */
const googleCloudAssociateCloudEngineer: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_google_cloud",
    slug: "google-cloud",
    name: "Google Cloud",
    sortOrder: 40,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "google-cloud-associate-cloud-engineer",
    name: "Google Cloud Certified Associate Cloud Engineer",
    japaneseName: "Google Cloud 認定 Associate Cloud Engineer",
    portalCategory: "Associate",
    description:
      "プロジェクトと請求の準備、Compute Engine・GKE・Cloud Run・ストレージ・ネットワークの構築と運用、監視とロギング、IAM とサービス アカウントを、Google Cloud の実務操作に沿って学ぶアソシエイト資格のコース",
    examDurationMinutes: 120,
    // 公式は50〜60問。アプリの模試は中央の55問とする。
    examQuestionCount: 55,
    // 合格点は非公表のため、アプリの判定の目安として70%。
    passingScorePercent: 70,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 40,
    recommendedStudyHoursMax: 80,
    prerequisiteText: "なし（Google Cloud の実務経験6か月以上を推奨）",
    releaseName: "Certification exam guide（2026-12-01 確認）",
    officialUrl: "https://cloud.google.com/learn/certification/cloud-engineer",
    updateMemo:
      "Google Cloud 公式の認定ページと試験ガイドを2026-12-01に確認。2時間・50〜60問・日本語あり・分野 ~20/~30/~30/~20%。合格点は非公表。",
    sortOrder: 41,
    categories: [
      ["setup-environment", "Setting up a cloud solution environment", 20],
      ["plan-implement", "Planning and implementing a cloud solution", 30],
      [
        "operations",
        "Ensuring the successful operation of a cloud solution",
        30,
      ],
      ["access-security", "Configuring access and security", 20],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-gcp-ace-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  categoryTargets: [
    ["setup-environment", 12],
    ["plan-implement", 18],
    ["operations", 18],
    ["access-security", 12],
  ],
  difficulties: [
    ["EASY", 14],
    ["MEDIUM", 32],
    ["HARD", 14],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

/**
 * AWS AI Practitioner（AIF-C01）。2026-11-30 に公式の認定ページと Exam Guide v1.2（2026-10-29）で確認。
 * 65問（採点対象50＋採点対象外15）・90分・合格700/1000・日本語あり・100 USD。新版・終了の告知なし
 * （伊・独の言語版のみ 2026-10-15 以降に終了）。
 * 配点: 1 AI と ML の基礎 20% / 2 生成 AI の基礎 24% / 3 基盤モデルの応用 28% /
 *       4 責任ある AI 14% / 5 AI ソリューションのセキュリティ・コンプライアンス・ガバナンス 14%
 * 問題はセッション完結方式で作る（Cloud Digital Leader と同じ流れ）。
 */
const awsAiPractitioner: CertificationPipelineConfig = {
  vendor: { id: "vendor_aws", slug: "aws", name: "AWS", sortOrder: 20 },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "aws-certified-ai-practitioner",
    name: "AWS Certified AI Practitioner (AIF-C01)",
    japaneseName: "AWS 認定 AI プラクティショナー（AIF-C01）",
    portalCategory: "Foundational",
    description:
      "AI・機械学習と生成AIの基礎、基盤モデルの活用（プロンプト・RAG・ファインチューニング・評価）、責任あるAI、AIのセキュリティとガバナンスを、AWSのサービスと結び付けて学ぶ入門資格のコース",
    examDurationMinutes: 90,
    examQuestionCount: 65,
    // 公式はスケールスコア 700/1000。アプリの模試は正答率で判定するため 70%。
    passingScorePercent: 70,
    difficultyLevel: 1,
    recommendedStudyHoursMin: 20,
    recommendedStudyHoursMax: 40,
    prerequisiteText:
      "なし（公式の目安は最大6か月程度の AWS 上の AI/ML 技術に触れた経験。必須ではない）",
    releaseName: "AIF-C01 Exam Guide v1.2（2026-10-29）",
    officialUrl:
      "https://aws.amazon.com/certification/certified-ai-practitioner/",
    updateMemo:
      "AWS公式の認定ページとExam Guide（https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html）を2026-11-30に確認。本試験は65問（採点対象50＋採点対象外15）・90分・合格700/1000。",
    sortOrder: 20,
    categories: [
      ["ai-ml-fundamentals", "Fundamentals of AI and ML", 20],
      ["genai-fundamentals", "Fundamentals of GenAI", 24],
      [
        "foundation-model-applications",
        "Applications of Foundation Models",
        28,
      ],
      ["responsible-ai", "Guidelines for Responsible AI", 14],
      [
        "ai-security-governance",
        "Security, Compliance, and Governance for AI Solutions",
        14,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-aws-aif-c01-v1",
  reviewVersion: "session-review-v1",
  target: 65,
  categoryTargets: [
    ["ai-ml-fundamentals", 13],
    ["genai-fundamentals", 16],
    ["foundation-model-applications", 18],
    ["responsible-ai", 9],
    ["ai-security-governance", 9],
  ],
  difficulties: [
    ["EASY", 13],
    ["MEDIUM", 39],
    ["HARD", 13],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const awsSolutionsArchitectAssociate: CertificationPipelineConfig = {
  vendor: { id: "vendor_aws", slug: "aws", name: "AWS", sortOrder: 20 },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "aws-certified-solutions-architect-associate",
    name: "AWS Certified Solutions Architect - Associate (SAA-C03)",
    japaneseName:
      "AWS 認定ソリューションアーキテクト – アソシエイト（SAA-C03）",
    portalCategory: "Associate",
    description:
      "Well-Architected フレームワークに沿って、セキュア・高い回復性・高パフォーマンス・コスト最適化の観点から AWS 上のアーキテクチャを設計する力を身につけるアソシエイト資格のコース",
    examDurationMinutes: 130,
    examQuestionCount: 65,
    // 公式はスケールスコア 720/1000。アプリの模試は正答率で判定するため 72%。
    passingScorePercent: 72,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 60,
    recommendedStudyHoursMax: 120,
    prerequisiteText:
      "なし（公式の目安は AWS のサービスを使ったクラウドソリューション設計の実務経験1年以上。必須ではない）",
    releaseName: "SAA-C03 Exam Guide v1.1（2026-10-29）",
    officialUrl:
      "https://aws.amazon.com/certification/certified-solutions-architect-associate/",
    updateMemo:
      "AWS公式の認定ページとExam Guide（https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html）を2026-11-30に確認。本試験は65問（採点対象50＋採点対象外15）・130分・合格720/1000。日本語あり（イタリア語版のみ2026-12-31終了）。",
    sortOrder: 30,
    categories: [
      ["secure-architectures", "Design Secure Architectures", 30],
      ["resilient-architectures", "Design Resilient Architectures", 26],
      [
        "high-performing-architectures",
        "Design High-Performing Architectures",
        24,
      ],
      [
        "cost-optimized-architectures",
        "Design Cost-Optimized Architectures",
        20,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-aws-saa-c03-v1",
  reviewVersion: "session-review-v1",
  target: 65,
  categoryTargets: [
    ["secure-architectures", 20],
    ["resilient-architectures", 17],
    ["high-performing-architectures", 15],
    ["cost-optimized-architectures", 13],
  ],
  difficulties: [
    ["EASY", 13],
    ["MEDIUM", 39],
    ["HARD", 13],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const awsDeveloperAssociate: CertificationPipelineConfig = {
  vendor: { id: "vendor_aws", slug: "aws", name: "AWS", sortOrder: 20 },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "aws-certified-developer-associate",
    name: "AWS Certified Developer - Associate (DVA-C03)",
    japaneseName: "AWS 認定デベロッパー – アソシエイト（DVA-C03）",
    portalCategory: "Associate",
    description:
      "Lambda・API Gateway・DynamoDB などを使ったアプリケーション開発、認証認可と暗号化、テストと CI/CD によるデプロイ、監視とトラブルシューティング、AI サービスの安全な組み込みを身につけるアソシエイト資格のコース",
    examDurationMinutes: 130,
    examQuestionCount: 65,
    // 公式はスケールスコア 720/1000。アプリの模試は正答率で判定するため 72%。
    passingScorePercent: 72,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 60,
    recommendedStudyHoursMax: 120,
    prerequisiteText:
      "なし（公式の目安は AWS を使ったクラウドアプリケーションの開発・保守の実務経験1年以上。必須ではない）",
    releaseName: "DVA-C03 Exam Guide（2026-12-01 から出題）",
    officialUrl:
      "https://aws.amazon.com/certification/certified-developer-associate/",
    updateMemo:
      "AWS公式の認定ページとExam Guide（https://docs.aws.amazon.com/aws-certification/latest/developer-associate-03/developer-associate-03.html）を2026-11-30に確認。DVA-C02 の受験は2026-11-30まで、DVA-C03 は2026-12-01から（登録は2026-10-27開始）。本試験は65問（採点対象50＋採点対象外15）・130分・合格720/1000。日本語あり。C03 で AI 支援開発ツールと AI サービスのセキュリティ（Task 2.3）、署名付き URL、コンテナ（ECR/ECS/EKS）が追加。",
    sortOrder: 40,
    categories: [
      ["development-with-aws-services", "Development with AWS Services", 30],
      ["security", "Security", 26],
      ["testing-and-deployment", "Testing and Deployment", 22],
      [
        "troubleshooting-and-optimization",
        "Troubleshooting and Optimization",
        22,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-aws-dva-c03-v1",
  reviewVersion: "session-review-v1",
  target: 65,
  categoryTargets: [
    ["development-with-aws-services", 20],
    ["security", 17],
    ["testing-and-deployment", 14],
    ["troubleshooting-and-optimization", 14],
  ],
  difficulties: [
    ["EASY", 13],
    ["MEDIUM", 39],
    ["HARD", 13],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const awsCloudOpsEngineerAssociate: CertificationPipelineConfig = {
  vendor: { id: "vendor_aws", slug: "aws", name: "AWS", sortOrder: 20 },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "aws-certified-cloudops-engineer-associate",
    name: "AWS Certified CloudOps Engineer - Associate (SOA-C03)",
    japaneseName: "AWS 認定 CloudOps エンジニア – アソシエイト（SOA-C03）",
    portalCategory: "Associate",
    description:
      "CloudWatch による監視と自動修復、Auto Scaling とバックアップによる信頼性、CloudFormation と Systems Manager による自動化、IAM・KMS などのセキュリティ運用、VPC・Route 53・CloudFront のネットワーク運用を身につけるアソシエイト資格のコース（旧 SysOps Administrator - Associate）",
    examDurationMinutes: 130,
    examQuestionCount: 65,
    // 公式はスケールスコア 720/1000。アプリの模試は正答率で判定するため 72%。
    passingScorePercent: 72,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 60,
    recommendedStudyHoursMax: 120,
    prerequisiteText:
      "なし（公式の目安は AWS でのクラウド運用の実務経験1年以上。必須ではない）",
    releaseName: "SOA-C03 Exam Guide",
    officialUrl:
      "https://aws.amazon.com/certification/certified-cloudops-engineer-associate/",
    updateMemo:
      "AWS公式の認定ページとExam Guide（https://docs.aws.amazon.com/aws-certification/latest/sysops-administrator-associate-03/sysops-administrator-associate-03.html）を2026-11-30に確認。旧称 SysOps Administrator - Associate。本試験は65問（採点対象50＋採点対象外15）・130分・合格720/1000、選択式と複数選択式のみ（ラボなし）。日本語あり（中国語簡体字・韓国語版は2026-11-19以降に終了と告知）。分野 22/22/22/16/18。",
    sortOrder: 50,
    categories: [
      [
        "monitoring-logging-remediation",
        "Monitoring, Logging, Analysis, Remediation, and Performance Optimization",
        22,
      ],
      [
        "reliability-business-continuity",
        "Reliability and Business Continuity",
        22,
      ],
      [
        "deployment-provisioning-automation",
        "Deployment, Provisioning, and Automation",
        22,
      ],
      ["security-compliance", "Security and Compliance", 16],
      ["networking-content-delivery", "Networking and Content Delivery", 18],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-aws-soa-c03-v1",
  reviewVersion: "session-review-v1",
  target: 65,
  categoryTargets: [
    ["monitoring-logging-remediation", 14],
    ["reliability-business-continuity", 14],
    ["deployment-provisioning-automation", 14],
    ["security-compliance", 11],
    ["networking-content-delivery", 12],
  ],
  difficulties: [
    ["EASY", 13],
    ["MEDIUM", 39],
    ["HARD", 13],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const awsDataEngineerAssociate: CertificationPipelineConfig = {
  vendor: { id: "vendor_aws", slug: "aws", name: "AWS", sortOrder: 20 },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "aws-certified-data-engineer-associate",
    name: "AWS Certified Data Engineer - Associate (DEA-C01)",
    japaneseName: "AWS 認定データエンジニア – アソシエイト（DEA-C01）",
    portalCategory: "Associate",
    description:
      "Kinesis・Glue・EMR・Lambda によるデータの取り込みと変換、Step Functions・MWAA によるパイプラインのオーケストレーション、S3・Redshift・DynamoDB などのデータストア設計とライフサイクル管理、Athena・CloudWatch による運用とデータ品質、Lake Formation・KMS・Macie によるセキュリティとガバナンスを身につけるアソシエイト資格のコース",
    examDurationMinutes: 130,
    examQuestionCount: 65,
    // 公式はスケールスコア 720/1000。アプリの模試は正答率で判定するため 72%。
    passingScorePercent: 72,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 60,
    recommendedStudyHoursMax: 120,
    prerequisiteText:
      "なし（公式の目安はデータエンジニアリングの実務経験2〜3年と AWS の実務経験1〜2年。必須ではない）",
    releaseName: "DEA-C01 Exam Guide v1.1（2025-12-12）",
    officialUrl:
      "https://aws.amazon.com/certification/certified-data-engineer-associate/",
    updateMemo:
      "AWS公式の認定ページとExam Guide（https://docs.aws.amazon.com/aws-certification/latest/data-engineer-associate-01/data-engineer-associate-01.html）を2026-11-30に確認。本試験は65問（採点対象50＋採点対象外15）・130分・合格720/1000、選択式と複数選択式。日本語あり。分野 34/26/22/18。後継版・終了日の告知なし。",
    sortOrder: 60,
    categories: [
      [
        "data-ingestion-transformation",
        "Data Ingestion and Transformation",
        34,
      ],
      ["data-store-management", "Data Store Management", 26],
      ["data-operations-support", "Data Operations and Support", 22],
      ["data-security-governance", "Data Security and Governance", 18],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-aws-dea-c01-v1",
  reviewVersion: "session-review-v1",
  target: 65,
  categoryTargets: [
    ["data-ingestion-transformation", 22],
    ["data-store-management", 17],
    ["data-operations-support", 14],
    ["data-security-governance", 12],
  ],
  difficulties: [
    ["EASY", 13],
    ["MEDIUM", 39],
    ["HARD", 13],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const awsMachineLearningEngineerAssociate: CertificationPipelineConfig = {
  vendor: { id: "vendor_aws", slug: "aws", name: "AWS", sortOrder: 20 },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "aws-certified-machine-learning-engineer-associate",
    name: "AWS Certified Machine Learning Engineer - Associate (MLA-C02)",
    japaneseName:
      "AWS 認定機械学習エンジニア – アソシエイト（MLA-C02）",
    portalCategory: "Associate",
    description:
      "Glue・Data Wrangler・Feature Store によるデータ準備と特徴量エンジニアリング、SageMaker AI の学習・チューニング・評価と Amazon Bedrock の基盤モデル選定・RAG・ナレッジベース、エンドポイントとパイプラインによるデプロイと MLOps、CloudWatch によるモニタリング・コスト最適化と IAM・VPC・Guardrails によるセキュリティを身につけるアソシエイト資格のコース",
    // 試験ガイドの形式（採点対象50＋採点対象外15）。ベータは85問・170分。
    examDurationMinutes: 130,
    examQuestionCount: 65,
    // 公式はスケールスコア 720/1000。アプリの模試は正答率で判定するため 72%。
    passingScorePercent: 72,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 60,
    recommendedStudyHoursMax: 120,
    prerequisiteText:
      "なし（公式の目安は SageMaker AI・Amazon Bedrock などの AWS の ML サービスの利用経験1年以上と、関連職種での経験約1年。必須ではない）",
    releaseName: "MLA-C02（2026-09-29 からベータ出題）",
    officialUrl:
      "https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/",
    updateMemo:
      "AWS公式の認定ページとExam Guide（https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02.html）を2026-11-30に確認。MLA-C01 は英語版が 2026-09-28 で終了し、日本語版は C02 の一般提供まで継続。C02 は 2026-09-29 からベータ（英語のみ・85問・170分）、一般提供の日程は未定で日本語は一般提供時に追加予定。試験ガイドの形式は採点対象50＋採点対象外15・合格720/1000、選択式と複数選択式。分野 28/24/24/24。",
    sortOrder: 70,
    categories: [
      ["ml-data-preparation", "Data Preparation for ML and AI", 28],
      [
        "ml-model-development",
        "ML Model and Foundation Model (FM) Development",
        24,
      ],
      [
        "ml-deployment-orchestration",
        "Deployment and Orchestration of ML and AI Workflows",
        24,
      ],
      [
        "ml-operations-security",
        "Operating, Monitoring, and Securing ML and AI Solutions",
        24,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-aws-mla-c02-v1",
  reviewVersion: "session-review-v1",
  target: 65,
  categoryTargets: [
    ["ml-data-preparation", 18],
    ["ml-model-development", 16],
    ["ml-deployment-orchestration", 16],
    ["ml-operations-security", 15],
  ],
  difficulties: [
    ["EASY", 13],
    ["MEDIUM", 39],
    ["HARD", 13],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const awsSolutionsArchitectProfessional: CertificationPipelineConfig = {
  vendor: { id: "vendor_aws", slug: "aws", name: "AWS", sortOrder: 20 },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "aws-certified-solutions-architect-professional",
    name: "AWS Certified Solutions Architect - Professional (SAP-C03)",
    japaneseName:
      "AWS 認定ソリューションアーキテクト – プロフェッショナル（SAP-C03）",
    portalCategory: "Professional",
    description:
      "イベント駆動・コンテナ・サーバーレスと Amazon Bedrock を組み込んだクラウドネイティブ設計、ハイブリッド接続とマルチアカウントのネットワーク、Organizations・Control Tower・IAM・KMS によるガバナンスとセキュリティ、料金モデルとデータ転送のコスト最適化、移行戦略と DR、IaC・CI/CD・オブザーバビリティによる運用自動化を、複雑なシナリオで判断するプロフェッショナル資格のコース",
    // 試験ガイドの形式（採点対象65＋採点対象外10）・180分。
    examDurationMinutes: 180,
    examQuestionCount: 75,
    // 公式はスケールスコア 750/1000。アプリの模試は正答率で判定するため 75%。
    passingScorePercent: 75,
    difficultyLevel: 4,
    recommendedStudyHoursMin: 120,
    recommendedStudyHoursMax: 200,
    prerequisiteText:
      "なし（公式の目安は AWS でのソリューション設計・実装の経験2年以上。Solutions Architect - Associate の取得は必須ではない）",
    releaseName: "SAP-C03（2026-11-17 から出題）",
    officialUrl:
      "https://aws.amazon.com/certification/certified-solutions-architect-professional/",
    updateMemo:
      "AWS公式の認定ページとExam Guide（https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03.html）を2026-11-30に確認。比較ページ（sap-03-comparison）に SAP-C02 は 2026-11-16 まで、SAP-C03 は 2026-11-17 から出題と記載。75問（採点対象65＋採点対象外10）・180分・合格750/1000、選択式と複数選択式、日本語あり。分野 25/25/15/15/20。",
    sortOrder: 80,
    categories: [
      [
        "sap-cloud-architecture",
        "Architecture Design and Implementation Built for the Cloud",
        25,
      ],
      ["sap-security-governance", "Security, Compliance, and Governance", 25],
      ["sap-cost-optimization", "Cost-Optimized Architecture Design", 15],
      [
        "sap-resilience-migration",
        "Resilience, Migration, and Business Continuity",
        15,
      ],
      [
        "sap-operational-excellence",
        "Operational Excellence and Automation",
        20,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-aws-sap-c03-v1",
  reviewVersion: "session-review-v1",
  target: 75,
  categoryTargets: [
    ["sap-cloud-architecture", 19],
    ["sap-security-governance", 19],
    ["sap-cost-optimization", 11],
    ["sap-resilience-migration", 11],
    ["sap-operational-excellence", 15],
  ],
  // プロフェッショナルのためシナリオ型の HARD を厚くする。
  difficulties: [
    ["EASY", 8],
    ["MEDIUM", 37],
    ["HARD", 30],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const awsGenerativeAiDeveloperProfessional: CertificationPipelineConfig = {
  vendor: { id: "vendor_aws", slug: "aws", name: "AWS", sortOrder: 20 },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "aws-certified-generative-ai-developer-professional",
    name: "AWS Certified Generative AI Developer - Professional (AIP-C01)",
    japaneseName:
      "AWS 認定生成 AI デベロッパー – プロフェッショナル（AIP-C01）",
    portalCategory: "Professional",
    description:
      "Amazon Bedrock の基盤モデル選定とクロスリージョン推論、Knowledge Bases・ベクトルストア・チャンキング・リランキングによる RAG、Prompt Management と Flows、Strands Agents・AgentCore・MCP によるエージェント、Guardrails・PII 保護・ガバナンスと責任ある AI、トークンコストとレイテンシの最適化、モデル評価とトラブルシューティングを、本番運用のシナリオで判断するプロフェッショナル資格のコース",
    // 試験ガイドの形式（採点対象65＋採点対象外10）・180分。
    examDurationMinutes: 180,
    examQuestionCount: 75,
    // 公式はスケールスコア 750/1000。アプリの模試は正答率で判定するため 75%。
    passingScorePercent: 75,
    difficultyLevel: 4,
    recommendedStudyHoursMin: 100,
    recommendedStudyHoursMax: 180,
    prerequisiteText:
      "なし（公式の目安は AWS などでの本番アプリ構築経験2年以上と、生成 AI ソリューションの実装経験1年。必須ではない）",
    releaseName: "AIP-C01",
    officialUrl:
      "https://aws.amazon.com/certification/certified-generative-ai-developer-professional/",
    updateMemo:
      "AWS公式の認定ページとExam Guide（https://docs.aws.amazon.com/aws-certification/latest/ai-professional-01/ai-professional-01.html）を2026-11-30に確認。ベータ表記はなく、75問（採点対象65＋採点対象外10）・180分・合格750/1000・300 USD、選択式と複数選択式、英語・日本語・韓国語・中国語（簡体字）。分野 31/26/20/12/11。",
    sortOrder: 100,
    categories: [
      [
        "aip-fm-integration-data",
        "Foundation Model Integration, Data Management, and Compliance",
        31,
      ],
      ["aip-implementation-integration", "Implementation and Integration", 26],
      [
        "aip-safety-security-governance",
        "AI Safety, Security, and Governance",
        20,
      ],
      [
        "aip-operational-efficiency",
        "Operational Efficiency and Optimization for GenAI Applications",
        12,
      ],
      [
        "aip-testing-troubleshooting",
        "Testing, Validation, and Troubleshooting",
        11,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-aws-aip-c01-v1",
  reviewVersion: "session-review-v1",
  target: 75,
  categoryTargets: [
    ["aip-fm-integration-data", 23],
    ["aip-implementation-integration", 20],
    ["aip-safety-security-governance", 15],
    ["aip-operational-efficiency", 9],
    ["aip-testing-troubleshooting", 8],
  ],
  // プロフェッショナルのためシナリオ型の HARD を厚くする。
  difficulties: [
    ["EASY", 8],
    ["MEDIUM", 37],
    ["HARD", 30],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const awsDevOpsEngineerProfessional: CertificationPipelineConfig = {
  vendor: { id: "vendor_aws", slug: "aws", name: "AWS", sortOrder: 20 },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "aws-certified-devops-engineer-professional",
    name: "AWS Certified DevOps Engineer - Professional (DOP-C02)",
    japaneseName: "AWS 認定 DevOps エンジニア – プロフェッショナル（DOP-C02）",
    portalCategory: "Professional",
    description:
      "CodePipeline・CodeBuild・CodeDeploy による CI/CD と自動テスト、CloudFormation・CDK・StackSets・Control Tower によるマルチアカウントの IaC とアカウント自動化、Systems Manager による構成・パッチ管理、マルチ AZ／マルチリージョンの回復性と DR、CloudWatch・X-Ray・CloudTrail による監視とログ分析、EventBridge を使ったインシデント対応と自動修復、IAM・Security Hub・GuardDuty などによるセキュリティ自動化を、複雑なシナリオで判断するプロフェッショナル資格のコース",
    // 試験ガイドの形式（採点対象65＋採点対象外10）・180分。
    examDurationMinutes: 180,
    examQuestionCount: 75,
    // 公式はスケールスコア 750/1000。アプリの模試は正答率で判定するため 75%。
    passingScorePercent: 75,
    difficultyLevel: 4,
    recommendedStudyHoursMin: 120,
    recommendedStudyHoursMax: 200,
    prerequisiteText:
      "なし（公式の目安は AWS 環境のプロビジョニング・運用・管理の経験2年以上と、SDLC・プログラミング／スクリプトの経験。アソシエイト資格の取得は必須ではない）",
    releaseName: "DOP-C02",
    officialUrl:
      "https://aws.amazon.com/certification/certified-devops-engineer-professional/",
    updateMemo:
      "AWS公式の認定ページとExam Guide（https://docs.aws.amazon.com/aws-certification/latest/devops-engineer-professional-02/devops-engineer-professional-02.html）を2026-11-30に確認。現行は DOP-C02 で、後継版や終了日の告知はない（韓国語版のみ 2026-12-31 で終了）。75問（採点対象65＋採点対象外10）・180分・合格750/1000、選択式と複数選択式、日本語あり。分野 22/17/15/15/14/17。",
    sortOrder: 90,
    categories: [
      ["dop-sdlc-automation", "SDLC Automation", 22],
      ["dop-config-management-iac", "Configuration Management and IaC", 17],
      ["dop-resilient-cloud", "Resilient Cloud Solutions", 15],
      ["dop-monitoring-logging", "Monitoring and Logging", 15],
      ["dop-incident-response", "Incident and Event Response", 14],
      ["dop-security-compliance", "Security and Compliance", 17],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-aws-dop-c02-v1",
  reviewVersion: "session-review-v1",
  target: 75,
  categoryTargets: [
    ["dop-sdlc-automation", 17],
    ["dop-config-management-iac", 13],
    ["dop-resilient-cloud", 11],
    ["dop-monitoring-logging", 11],
    ["dop-incident-response", 10],
    ["dop-security-compliance", 13],
  ],
  // プロフェッショナルのためシナリオ型の HARD を厚くする。
  difficulties: [
    ["EASY", 8],
    ["MEDIUM", 37],
    ["HARD", 30],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const awsSecuritySpecialty: CertificationPipelineConfig = {
  vendor: { id: "vendor_aws", slug: "aws", name: "AWS", sortOrder: 20 },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "aws-certified-security-specialty",
    name: "AWS Certified Security - Specialty (SCS-C03)",
    japaneseName: "AWS 認定セキュリティ – 専門知識（SCS-C03）",
    portalCategory: "Specialty",
    description:
      "GuardDuty・Security Hub CSPM・Security Lake・CloudTrail による検出とログ設計、Detective や Systems Manager を使ったインシデント対応とフォレンジック、WAF・Shield・Network Firewall・Verified Access によるエッジとネットワークの防御、IAM・Identity Center・Cognito による認証と最小権限の認可、KMS・CloudHSM・Secrets Manager・Object Lock によるデータ保護、Organizations・Control Tower・SCP/RCP によるガバナンスを、複雑なシナリオで判断する専門資格のコース",
    // 試験ガイドの形式（採点対象50＋採点対象外15）・170分。
    examDurationMinutes: 170,
    examQuestionCount: 65,
    // 公式はスケールスコア 750/1000。アプリの模試は正答率で判定するため 75%。
    passingScorePercent: 75,
    difficultyLevel: 4,
    recommendedStudyHoursMin: 100,
    recommendedStudyHoursMax: 180,
    prerequisiteText:
      "なし（公式の目安は AWS のセキュリティソリューションの設計・実装の経験。Associate 資格の取得は必須ではない）",
    releaseName: "SCS-C03（2025-12-02 から出題）",
    officialUrl:
      "https://aws.amazon.com/certification/certified-security-specialty/",
    updateMemo:
      "AWS公式の認定ページとExam Guide（https://docs.aws.amazon.com/aws-certification/latest/security-specialty-03/security-specialty-03.html）を2026-11-30に確認。比較の付録に SCS-C02 は 2025-12-01 まで、SCS-C03 は 2025-12-02 から出題と記載。65問（採点対象50＋採点対象外15）・170分・合格750/1000、選択式と複数選択式、日本語あり。分野 16/14/18/20/18/14。",
    sortOrder: 110,
    categories: [
      ["scs-detection", "Detection", 16],
      ["scs-incident-response", "Incident Response", 14],
      ["scs-infrastructure-security", "Infrastructure Security", 18],
      ["scs-identity-access", "Identity and Access Management", 20],
      ["scs-data-protection", "Data Protection", 18],
      ["scs-governance", "Security Foundations and Governance", 14],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-aws-scs-c03-v1",
  reviewVersion: "session-review-v1",
  target: 65,
  categoryTargets: [
    ["scs-detection", 10],
    ["scs-incident-response", 9],
    ["scs-infrastructure-security", 12],
    ["scs-identity-access", 13],
    ["scs-data-protection", 12],
    ["scs-governance", 9],
  ],
  // 専門資格のためシナリオ型の HARD を厚くする。
  difficulties: [
    ["EASY", 6],
    ["MEDIUM", 28],
    ["HARD", 31],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const azureDataFundamentals: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_azure",
    slug: "azure",
    name: "Microsoft Azure",
    sortOrder: 30,
  },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "microsoft-azure-data-fundamentals",
    name: "Microsoft Certified: Azure Data Fundamentals (DP-900)",
    japaneseName: "Microsoft 認定: Azure Data Fundamentals（DP-900）",
    portalCategory: "Fundamentals",
    description:
      "構造化・半構造化・非構造化データとトランザクション／分析ワークロードの基礎、正規化と SQL、Azure SQL ファミリーとオープンソース DB、Blob・Files・Table ストレージと Azure Cosmos DB、Microsoft Fabric・Azure Databricks による大規模分析とリアルタイム分析、Power BI の可視化を学ぶ入門資格のコース",
    examDurationMinutes: 45,
    // 公式の問題数は非公表。AZ-900 と同じく模試は50問とする。
    examQuestionCount: 50,
    passingScorePercent: 70,
    difficultyLevel: 1,
    recommendedStudyHoursMin: 15,
    recommendedStudyHoursMax: 30,
    prerequisiteText:
      "なし（データの基本概念と Azure のデータサービスの基礎知識を示す入門資格）",
    releaseName: "Skills measured as of 2026-07-21",
    officialUrl:
      "https://learn.microsoft.com/ja-jp/credentials/certifications/azure-data-fundamentals/",
    updateMemo:
      "Microsoft Learn の認定ページと学習ガイド（https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-900、Skills measured as of 2026-07-21）を2026-11-30に確認。試験時間45分・合格700/1000、日本語あり、終了・後継の告知なし。問題数は公式に明記なし。分野 25-30/20-25/15-20/25-30%。",
    sortOrder: 31,
    // レンジの中央値（27.5/22.5/17.5/27.5、合計95）を合計100に換算して整数化。
    categories: [
      ["dp900-core-data-concepts", "Describe core data concepts", 29],
      [
        "dp900-relational-data",
        "Identify considerations for relational data on Azure",
        24,
      ],
      [
        "dp900-non-relational-data",
        "Describe considerations for working with non-relational data on Azure",
        18,
      ],
      [
        "dp900-analytics-workload",
        "Describe an analytics workload on Azure",
        29,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-azure-dp-900-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  // 各分野の比率が公式レンジ内に収まる配分（28.3% / 23.3% / 18.3% / 30.0%）。
  categoryTargets: [
    ["dp900-core-data-concepts", 17],
    ["dp900-relational-data", 14],
    ["dp900-non-relational-data", 11],
    ["dp900-analytics-workload", 18],
  ],
  difficulties: [
    ["EASY", 14],
    ["MEDIUM", 36],
    ["HARD", 10],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const azureAiAppsAgentsDeveloper: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_azure",
    slug: "azure",
    name: "Microsoft Azure",
    sortOrder: 30,
  },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "microsoft-azure-ai-apps-agents-developer",
    name: "Microsoft Certified: Azure AI Apps and Agents Developer Associate (AI-103)",
    japaneseName:
      "Microsoft 認定: Azure AI Apps and Agents Developer Associate（AI-103）",
    portalCategory: "Associate",
    description:
      "Microsoft Foundry でのモデル選定・デプロイ・監視・セキュリティ、責任ある AI（コンテンツフィルターやプロンプトシールド）、RAG とエージェント（Foundry Agent Service・ツール・マルチエージェント）の構築と評価、画像生成やマルチモーダル理解、Language・Translator・Speech によるテキストと音声の分析、Azure AI Search と Content Understanding による情報抽出を学ぶアソシエイト資格のコース（AI-102 の後継）",
    examDurationMinutes: 120,
    // 公式の問題数は非公表。アプリの模試は一般的な範囲（40〜60問）の中央の50問とする。
    examQuestionCount: 50,
    passingScorePercent: 70,
    difficultyLevel: 3,
    recommendedStudyHoursMin: 60,
    recommendedStudyHoursMax: 120,
    prerequisiteText:
      "なし（公式の目安は Python でのアプリ開発経験と、生成 AI と Azure サービスの基礎知識）",
    releaseName: "AI-103 Skills measured as of 2026-04-16",
    officialUrl:
      "https://learn.microsoft.com/ja-jp/credentials/certifications/azure-ai-apps-and-agents-developer-associate/",
    updateMemo:
      "Microsoft Learn の認定ページと学習ガイド（https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-103、Skills measured as of 2026-04-16）を2026-11-30に確認。120分・合格700、日本語あり。AI-102（Azure AI Engineer Associate）は 2026-06-30 に終了済みのため後継の AI-103 で作成。分野 25-30/30-35/10-15/10-15/10-15%。",
    sortOrder: 42,
    categories: [
      ["ai103-plan-manage", "Plan and manage an Azure AI solution", 28],
      [
        "ai103-generative-agentic",
        "Implement generative AI and agentic solutions",
        33,
      ],
      ["ai103-computer-vision", "Implement computer vision solutions", 13],
      ["ai103-text-analysis", "Implement text analysis solutions", 13],
      [
        "ai103-information-extraction",
        "Implement information extraction solutions",
        13,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-azure-ai-103-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  // 各分野のレンジ中央で按分し、比率がレンジ内に収まる配分（26.7% / 33.3% / 13.3% ×3）。
  categoryTargets: [
    ["ai103-plan-manage", 16],
    ["ai103-generative-agentic", 20],
    ["ai103-computer-vision", 8],
    ["ai103-text-analysis", 8],
    ["ai103-information-extraction", 8],
  ],
  difficulties: [
    ["EASY", 12],
    ["MEDIUM", 36],
    ["HARD", 12],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const azureAdministratorAssociate: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_azure",
    slug: "azure",
    name: "Microsoft Azure",
    sortOrder: 30,
  },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "microsoft-azure-administrator-associate",
    name: "Microsoft Certified: Azure Administrator Associate (AZ-104)",
    japaneseName: "Microsoft 認定: Azure Administrator Associate（AZ-104）",
    portalCategory: "Associate",
    description:
      "Microsoft Entra ID のユーザー・グループと Azure RBAC・Azure Policy によるガバナンス、ストレージアカウントと Azure Files / Blob Storage、ARM テンプレート・Bicep・仮想マシン・コンテナー・App Service、仮想ネットワーク・NSG・プライベートエンドポイント・負荷分散、Azure Monitor と Azure Backup / Site Recovery による監視と復旧を扱う、Azure 管理者向けアソシエイト資格のコース",
    examDurationMinutes: 100,
    // 公式の問題数は非公表。アプリの模試は 60問とする。
    examQuestionCount: 60,
    passingScorePercent: 70,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 60,
    recommendedStudyHoursMax: 120,
    prerequisiteText:
      "なし（公式の目安は Azure 環境の実装・管理・監視の経験と、PowerShell・Azure CLI・Azure portal・ARM テンプレート/Bicep・Microsoft Entra ID の利用経験）",
    releaseName: "Skills measured as of 2026-04-17",
    officialUrl:
      "https://learn.microsoft.com/ja-jp/credentials/certifications/azure-administrator/",
    updateMemo:
      "Microsoft Learn の認定ページと学習ガイド（https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-104、Skills measured as of 2026-04-17）を2026-11-30に確認。試験時間100分・合格700/1000、日本語あり、終了・後継の告知なし。問題数は公式に明記なし。分野 20-25/15-20/20-25/15-20/10-15%（各レンジの中央値を合計100に換算して 24/19/24/19/14）。",
    sortOrder: 40,
    categories: [
      ["az104-identity-governance", "Manage Azure identities and governance", 24],
      ["az104-storage", "Implement and manage storage", 19],
      ["az104-compute", "Deploy and manage Azure compute resources", 24],
      ["az104-networking", "Implement and manage virtual networking", 19],
      ["az104-monitor-maintain", "Monitor and maintain Azure resources", 14],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-azure-az-104-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  // 各レンジの中央値（22.5/17.5/22.5/17.5/12.5）の比で 60問を配分。
  categoryTargets: [
    ["az104-identity-governance", 15],
    ["az104-storage", 11],
    ["az104-compute", 15],
    ["az104-networking", 11],
    ["az104-monitor-maintain", 8],
  ],
  difficulties: [
    ["EASY", 12],
    ["MEDIUM", 36],
    ["HARD", 12],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const securityComplianceIdentityFundamentals: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_azure",
    slug: "azure",
    name: "Microsoft Azure",
    sortOrder: 30,
  },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "microsoft-security-compliance-identity-fundamentals",
    name: "Microsoft Certified: Security, Compliance, and Identity Fundamentals (SC-900)",
    japaneseName:
      "Microsoft 認定: セキュリティ、コンプライアンス、ID の基礎（SC-900）",
    portalCategory: "Fundamentals",
    description:
      "ゼロトラスト・多層防御・責任共有モデルなどの基本概念、Microsoft Entra ID の認証・条件付きアクセス・ID ガバナンス、Defender for Cloud・Microsoft Sentinel・Defender XDR によるセキュリティ、Microsoft Purview によるコンプライアンスと情報保護を学ぶ入門資格のコース",
    examDurationMinutes: 45,
    // 公式の問題数は非公表。AZ-900 と同じく模試は50問とする。
    examQuestionCount: 50,
    passingScorePercent: 70,
    difficultyLevel: 1,
    recommendedStudyHoursMin: 15,
    recommendedStudyHoursMax: 30,
    prerequisiteText:
      "なし（Microsoft のセキュリティ・コンプライアンス・ID の基礎知識を示す入門資格）",
    releaseName: "Skills measured as of 2026-10-21",
    officialUrl:
      "https://learn.microsoft.com/ja-jp/credentials/certifications/security-compliance-and-identity-fundamentals/",
    updateMemo:
      "Microsoft Learn の認定ページと学習ガイド（https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/sc-900、Skills measured as of 2026-10-21）を2026-11-30に確認。試験時間45分・合格700、日本語あり。問題数は公式に明記なし。終了・後継の告知なし。分野 10-15/25-30/35-40/20-25%。",
    sortOrder: 32,
    categories: [
      [
        "sc900-concepts",
        "Describe the concepts of security, compliance, and identity",
        13,
      ],
      ["sc900-entra", "Describe the capabilities of Microsoft Entra", 27],
      [
        "sc900-security-solutions",
        "Describe the capabilities of Microsoft security solutions",
        38,
      ],
      [
        "sc900-compliance-solutions",
        "Describe the capabilities of Microsoft compliance solutions",
        22,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-azure-sc-900-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  // 各分野の重みレンジの中央値で配分（13.3% / 26.7% / 38.3% / 21.7%、いずれも公式レンジ内）。
  categoryTargets: [
    ["sc900-concepts", 8],
    ["sc900-entra", 16],
    ["sc900-security-solutions", 23],
    ["sc900-compliance-solutions", 13],
  ],
  difficulties: [
    ["EASY", 12],
    ["MEDIUM", 36],
    ["HARD", 12],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const azureAiCloudDeveloperAssociate: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_azure",
    slug: "azure",
    name: "Microsoft Azure",
    sortOrder: 30,
  },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "microsoft-azure-ai-cloud-developer-associate",
    name: "Microsoft Certified: Azure AI Cloud Developer Associate (AI-200)",
    japaneseName: "Microsoft 認定: Azure AI Cloud Developer Associate（AI-200）",
    portalCategory: "Associate",
    description:
      "Container Registry・Container Apps・AKS によるコンテナーのホスト、Cosmos DB for NoSQL・Azure Database for PostgreSQL（pgvector）・Azure Managed Redis を使ったベクトル検索と RAG のデータ層、Service Bus・Event Grid・Azure Functions によるイベント駆動の処理、Key Vault・App Configuration・OpenTelemetry・KQL によるセキュリティと監視を学ぶ、AI アプリのバックエンド開発者向けアソシエイト資格のコース（旧 AZ-204 の後継）",
    examDurationMinutes: 120,
    // 公式の問題数は非公表。アプリの模試は60問とする。
    examQuestionCount: 60,
    passingScorePercent: 70,
    difficultyLevel: 3,
    recommendedStudyHoursMin: 60,
    recommendedStudyHoursMax: 120,
    prerequisiteText:
      "なし（公式の目安は Azure SDK と Python によるバックエンド開発、コンテナー、ベクトルデータベースの実務経験）",
    releaseName: "AI-200（AZ-204 の後継。認定ページ 2026-10-07 更新）",
    officialUrl:
      "https://learn.microsoft.com/ja-jp/credentials/certifications/azure-ai-cloud-developer-associate/",
    updateMemo:
      "Microsoft Learn の AZ-204 学習ガイドに「2026-07-31 に廃止」と表示され、Skills Hub Blog の廃止一覧で後継は AI-200（Azure AI Cloud Developer Associate）と案内。AI-200 の認定ページ（2026-10-07 更新、120分、日本語あり）と学習ガイド（https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-200）を2026-11-30に確認。合格700/1000。問題数は公式に明記なし。分野 20–25/25–30/20–25/20–25%。",
    sortOrder: 41,
    categories: [
      ["ai200-containerized", "Develop containerized solutions on Azure", 24],
      [
        "ai200-data-management",
        "Develop AI solutions by using Azure data management services",
        28,
      ],
      ["ai200-connect-services", "Connect to and consume Azure services", 24],
      [
        "ai200-secure-monitor",
        "Secure, monitor, and troubleshoot Azure solutions",
        24,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-azure-ai-200-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  // 各分野レンジの中央値（22.5/27.5/22.5/22.5）を合計100に正規化した 24/28/24/24 で按分（23.3% / 28.3% / 23.3% / 25.0%）。
  categoryTargets: [
    ["ai200-containerized", 14],
    ["ai200-data-management", 17],
    ["ai200-connect-services", 14],
    ["ai200-secure-monitor", 15],
  ],
  // アソシエイトだがシナリオ判断の問題を厚めにする。
  difficulties: [
    ["EASY", 12],
    ["MEDIUM", 32],
    ["HARD", 16],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const azureSolutionsArchitectExpert: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_azure",
    slug: "azure",
    name: "Microsoft Azure",
    sortOrder: 30,
  },
  outlineVerifiedAt: new Date("2026-11-30T00:00:00.000Z"),
  certification: {
    slug: "microsoft-azure-solutions-architect-expert",
    name: "Microsoft Certified: Azure Solutions Architect Expert (AZ-305)",
    japaneseName:
      "Microsoft 認定: Azure Solutions Architect Expert（AZ-305）",
    portalCategory: "Expert",
    description:
      "Azure Monitor・Microsoft Entra ID・Key Vault・Azure Policy によるID・ガバナンス・監視の設計、Azure SQL・Cosmos DB・Blob Storage・Data Factory によるデータストレージと統合の設計、Azure Backup・Site Recovery・可用性ゾーンによる事業継続の設計、VM・コンテナー・サーバーレス・メッセージング・移行・ネットワークのインフラ設計を、要件に沿ったシナリオで判断するエキスパート資格のコース",
    // 公式ページに試験時間・問題数の記載なし。ロールベース試験で一般的な100分とし、
    // 模試は一般的な範囲（40〜60問）の中央の50問とする。
    examDurationMinutes: 100,
    examQuestionCount: 50,
    // 公式は 700/1000。アプリの模試は正答率で判定するため 70%。
    passingScorePercent: 70,
    difficultyLevel: 4,
    recommendedStudyHoursMin: 80,
    recommendedStudyHoursMax: 150,
    prerequisiteText:
      "Microsoft Certified: Azure Administrator Associate（AZ-104）の取得が認定の必須条件（AZ-305 の受験自体は先に可能）",
    releaseName: "Skills measured as of 2026-04-17",
    officialUrl:
      "https://learn.microsoft.com/ja-jp/credentials/certifications/azure-solutions-architect/",
    updateMemo:
      "Microsoft Learn の認定ページ・試験ページ・学習ガイド（https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-305、Skills measured as of 2026-04-17）を2026-11-30に確認。合格700、日本語あり、終了日の告知なし。試験時間・問題数は公式ページに記載なし。分野 25–30/20–25/15–20/30–35%。",
    sortOrder: 50,
    categories: [
      [
        "az305-identity-governance-monitoring",
        "Design identity, governance, and monitoring solutions",
        27,
      ],
      ["az305-data-storage", "Design data storage solutions", 23],
      ["az305-business-continuity", "Design business continuity solutions", 18],
      ["az305-infrastructure", "Design infrastructure solutions", 32],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-azure-az-305-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  // 各分野のレンジ中央（27.5 / 22.5 / 17.5 / 32.5%）に沿った配分。比率 26.7 / 23.3 / 18.3 / 31.7% で全分野が公式レンジ内。
  categoryTargets: [
    ["az305-identity-governance-monitoring", 16],
    ["az305-data-storage", 14],
    ["az305-business-continuity", 11],
    ["az305-infrastructure", 19],
  ],
  // エキスパート資格のためシナリオ型の HARD を厚くする。
  difficulties: [
    ["EASY", 5],
    ["MEDIUM", 27],
    ["HARD", 28],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

/**
 * OutSystems Associate Developer（ODC）。2026-12-01 に公式の認定ページ（outsystems.com/certifications）と
 * 試験準備ページ（learn.outsystems.com）で確認。120分・200 USD・英/西/日/葡（BR）。
 * O11 版（Associate Developer (O11)）も併存するが、ODC 版を採用（一覧の先頭で、準備ジャーニーは ODC 専用、
 * 説明文が「認定開発者への最初のステップ」としている。DECISIONS.md 参照）。
 * 問題数・合格点・出題分野の配点は公開ページに記載がない（準備ジャーニーはログインが必要）。
 * 分野はODC公式ドキュメントの構成に沿ったアプリ独自の区分で、配点もアプリ独自の目安。
 */
const outsystemsAssociateDeveloper: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_outsystems",
    slug: "outsystems",
    name: "OutSystems",
    sortOrder: 50,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "outsystems-associate-developer-odc",
    name: "OutSystems Associate Developer (ODC)",
    japaneseName: "OutSystems アソシエイト開発者（ODC）",
    portalCategory: "Associate",
    description:
      "OutSystems Developer Cloud（ODC）でのWeb・モバイルアプリ開発の基礎（データモデル、データ取得、ロジック、画面とブロック、ロール、REST連携、公開とデプロイ）を学ぶ入門資格のコース",
    examDurationMinutes: 120,
    // 公式の問題数は公開ページに記載なし。アプリの模試は50問とする。
    examQuestionCount: 50,
    // 合格点も公開ページに記載なし。アプリの判定の目安として70%。
    passingScorePercent: 70,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 30,
    recommendedStudyHoursMax: 60,
    prerequisiteText:
      "なし（ODC Studio で簡単なWeb・モバイルアプリを作った経験があると望ましい）",
    releaseName: "Associate Developer (ODC)（2026-12-01 確認）",
    officialUrl: "https://www.outsystems.com/certifications/",
    updateMemo:
      "OutSystems 公式の認定ページと試験準備ページを2026-12-01に確認。ODC版を採用。120分・200 USD・日本語あり。問題数・合格点・配点は非公表のため、分野と配点はODC公式ドキュメントに沿ったアプリ独自の区分。",
    sortOrder: 10,
    categories: [
      ["odc-platform-lifecycle", "ODC Platform, Assets and Lifecycle", 15],
      ["data-modeling", "Data Modeling", 20],
      ["data-fetching", "Fetching and Displaying Data", 15],
      ["application-logic", "Application Logic and Exceptions", 20],
      ["reactive-ui", "Screens, Blocks and UI Lifecycle", 15],
      [
        "security-integration",
        "End-User Roles and REST Integration",
        15,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-outsystems-ad-odc-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  categoryTargets: [
    ["odc-platform-lifecycle", 9],
    ["data-modeling", 12],
    ["data-fetching", 9],
    ["application-logic", 12],
    ["reactive-ui", 9],
    ["security-integration", 9],
  ],
  difficulties: [
    ["EASY", 11],
    ["MEDIUM", 34],
    ["HARD", 15],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const googleCloudProfessionalCloudArchitect: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_google_cloud",
    slug: "google-cloud",
    name: "Google Cloud",
    sortOrder: 40,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "google-cloud-professional-cloud-architect",
    name: "Google Cloud Certified Professional Cloud Architect",
    japaneseName: "Google Cloud 認定 Professional Cloud Architect",
    portalCategory: "Professional",
    description:
      "ビジネス要件・技術要件からのアーキテクチャ設計と移行計画、VPC・ハイブリッド接続・ストレージ・GKE／Cloud Run などの構成、IAM・VPC Service Controls・Cloud KMS によるセキュリティとコンプライアンス、SDLC・CI/CD・DR などのプロセス最適化、実装支援、Google Cloud Observability による運用を、シナリオで判断するプロフェッショナル資格のコース",
    examDurationMinutes: 120,
    // 公式は50〜60問（うちケーススタディ設問が20〜30%）。アプリの模試は中央の55問とする。
    examQuestionCount: 55,
    // 合格点は非公表のため、アプリの判定の目安として70%。
    passingScorePercent: 70,
    difficultyLevel: 4,
    recommendedStudyHoursMin: 80,
    recommendedStudyHoursMax: 150,
    prerequisiteText:
      "なし（業界経験3年以上、うち Google Cloud でのソリューション設計・管理1年以上を推奨）",
    releaseName: "Exam guide（ケーススタディ v6.1）",
    officialUrl: "https://cloud.google.com/learn/certification/cloud-architect",
    updateMemo:
      "Google Cloud 公式の認定ページと標準試験の試験ガイドを2026-12-01に確認。120分・50〜60問・日本語あり、ケーススタディ4件（Altostrat Media / Cymbal Retail / EHR Healthcare / KnightMotives Automotive、v6.1）から2件が出題され設問の20〜30%。合格点は非公表。分野 ~25/17.5/17.5/15/12.5/12.5%。更新用の短縮版（Renewal exam、60分・25問）は対象外。",
    sortOrder: 50,
    categories: [
      [
        "pca-design-planning",
        "Designing and planning a cloud solution architecture",
        25,
      ],
      [
        "pca-manage-provision",
        "Managing and provisioning a cloud solution infrastructure",
        18,
      ],
      ["pca-security-compliance", "Designing for security and compliance", 17],
      [
        "pca-analyze-optimize",
        "Analyzing and optimizing technical and business processes",
        15,
      ],
      ["pca-manage-implementation", "Managing implementation", 13],
      [
        "pca-operations-excellence",
        "Ensuring solution and operations excellence",
        12,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-gcp-pca-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  // 公式の配点（~25 / 17.5 / 17.5 / 15 / 12.5 / 12.5%）を60問に按分。
  categoryTargets: [
    ["pca-design-planning", 15],
    ["pca-manage-provision", 11],
    ["pca-security-compliance", 10],
    ["pca-analyze-optimize", 9],
    ["pca-manage-implementation", 8],
    ["pca-operations-excellence", 7],
  ],
  // プロフェッショナル資格のためシナリオ型の HARD を厚くする。
  difficulties: [
    ["EASY", 5],
    ["MEDIUM", 27],
    ["HARD", 28],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

/**
 * Google Cloud Professional Data Engineer。2026-12-01 に公式の認定ページと試験ガイド（v4.2）で確認。
 * 120分・40〜50問・日本語あり・200 USD。新版・終了の告知なし。分野 ~22/~25/~20/~15/~18%。
 */
const googleCloudProfessionalDataEngineer: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_google_cloud",
    slug: "google-cloud",
    name: "Google Cloud",
    sortOrder: 40,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "google-cloud-professional-data-engineer",
    name: "Google Cloud Certified Professional Data Engineer",
    japaneseName: "Google Cloud 認定 Professional Data Engineer",
    portalCategory: "Professional",
    description:
      "BigQuery・Dataflow・Pub/Sub・Managed Service for Apache Spark（旧 Dataproc）・Managed Service for Apache Kafka・Cloud Composer・Knowledge Catalog（旧 Dataplex Universal Catalog）などを使い、データ処理システムの設計、取り込みと処理、保存、分析と AI への活用、運用の自動化を、要件に沿ったシナリオで判断するプロフェッショナル資格のコース",
    examDurationMinutes: 120,
    // 公式は40〜50問。アプリの模試は上限の50問とする。
    examQuestionCount: 50,
    // 合格点は非公表のため、アプリの判定の目安として70%。
    passingScorePercent: 70,
    difficultyLevel: 4,
    recommendedStudyHoursMin: 80,
    recommendedStudyHoursMax: 150,
    prerequisiteText:
      "なし（業界経験3年以上、うち Google Cloud でのデータソリューションの設計・管理1年以上を推奨）",
    releaseName: "Exam guide v4.2",
    officialUrl: "https://cloud.google.com/learn/certification/data-engineer",
    updateMemo:
      "Google Cloud 公式の認定ページと試験ガイド v4.2 を2026-12-01に確認。120分・40〜50問（単一選択・複数選択）・日本語あり・200 USD。合格点は非公表。分野 ~22/~25/~20/~15/~18%。",
    sortOrder: 51,
    categories: [
      ["pde-design", "Designing data processing systems", 22],
      ["pde-ingest-process", "Ingesting and processing the data", 25],
      ["pde-store", "Storing the data", 20],
      ["pde-analysis", "Preparing and using data for analysis", 15],
      ["pde-maintain-automate", "Maintaining and automating data workloads", 18],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-gcp-pde-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  // 公式の比率（22 / 25 / 20 / 15 / 18%）を60問に按分（13.2 / 15 / 12 / 9 / 10.8）。
  categoryTargets: [
    ["pde-design", 13],
    ["pde-ingest-process", 15],
    ["pde-store", 12],
    ["pde-analysis", 9],
    ["pde-maintain-automate", 11],
  ],
  // プロフェッショナル資格のためシナリオ型の HARD を厚くする。
  difficulties: [
    ["EASY", 6],
    ["MEDIUM", 30],
    ["HARD", 24],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const googleCloudProfessionalMachineLearningEngineer: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_google_cloud",
    slug: "google-cloud",
    name: "Google Cloud",
    sortOrder: 40,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "google-cloud-professional-machine-learning-engineer",
    name: "Google Cloud Certified Professional Machine Learning Engineer",
    japaneseName: "Google Cloud 認定 Professional Machine Learning Engineer",
    portalCategory: "Professional",
    description:
      "BigQuery ML・AutoML・Model Garden の Gemini によるローコード AI、Feature Store・Workbench・Experiments によるデータとモデルの管理、サーバーレス トレーニング・分散学習・ハイパーパラメータ調整、エンドポイントへのデプロイとスケーリング、Pipelines による MLOps、Model Monitoring・Model Armor による監視と安全対策を、Gemini Enterprise Agent Platform（旧 Vertex AI）を中心にシナリオで判断するプロフェッショナル資格のコース",
    examDurationMinutes: 120,
    // 公式は50〜60問。アプリの模試は中央の55問とする。
    examQuestionCount: 55,
    // 合格点は非公表のため、アプリの判定の目安として70%。
    passingScorePercent: 70,
    difficultyLevel: 4,
    recommendedStudyHoursMin: 80,
    recommendedStudyHoursMax: 150,
    prerequisiteText:
      "なし（推奨: 業界経験3年以上、うち Google Cloud でのソリューション設計・運用1年以上）",
    releaseName: "Exam guide as of 2026-06-01",
    officialUrl:
      "https://cloud.google.com/learn/certification/machine-learning-engineer",
    updateMemo:
      "Google Cloud 公式の認定ページと試験ガイド（Certification exam guide as of June 1, 2026。Vertex AI から Gemini Enterprise Agent Platform への移行を反映）を2026-12-01に確認。120分・50〜60問・英語/日本語。合格点は非公表。分野 13/16/21/20/18/13%。",
    sortOrder: 52,
    categories: [
      ["pmle-low-code-ai", "Architecting low-code AI solutions", 13],
      [
        "pmle-data-model-collaboration",
        "Collaborating within and across teams to manage data and models",
        16,
      ],
      ["pmle-scaling-prototypes", "Scaling prototypes into ML models", 21],
      ["pmle-serving-scaling", "Serving and scaling models", 20],
      [
        "pmle-ml-pipelines",
        "Automating and orchestrating ML pipelines",
        18,
      ],
      // 公式は約13%。公式の重みの合計が101%になるため、設定の合計を100にそろえて12とする。
      ["pmle-monitoring-ai", "Monitoring AI solutions", 12],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-gcp-pmle-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  // 公式の重み（13/16/21/20/18/13%）を60問に最大剰余法で割り当てた配分。
  categoryTargets: [
    ["pmle-low-code-ai", 8],
    ["pmle-data-model-collaboration", 9],
    ["pmle-scaling-prototypes", 12],
    ["pmle-serving-scaling", 12],
    ["pmle-ml-pipelines", 11],
    ["pmle-monitoring-ai", 8],
  ],
  // プロフェッショナル資格のためシナリオ型の HARD を厚くする。
  difficulties: [
    ["EASY", 6],
    ["MEDIUM", 28],
    ["HARD", 26],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

/** 国内: IPA 基本情報技術者試験（FE）。科目A（知識）中心、科目B は文章で読める範囲だけ（DECISIONS.md 参照）。 */
const ipaFundamentalInformationTechnologyEngineer: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_ipa",
    slug: "ipa",
    name: "IPA（情報処理技術者試験）",
    sortOrder: 60,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "ipa-fundamental-information-technology-engineer",
    name: "Fundamental Information Technology Engineer Examination (FE)",
    japaneseName: "基本情報技術者試験",
    portalCategory: "国家試験（基礎）",
    description:
      "IPA の国家試験「基本情報技術者試験」（レベル2）の科目A（テクノロジ・マネジメント・ストラテジ）を中心に、科目B（アルゴリズムと情報セキュリティ）の考え方を学ぶコース",
    // 公式: 科目A 90分・60問（四肢択一）、科目B 100分・20問。アプリの模試は科目A相当。
    examDurationMinutes: 90,
    examQuestionCount: 60,
    // 公式は IRT で 600点／1,000点満点。アプリの判定の目安として60%。
    passingScorePercent: 60,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 100,
    recommendedStudyHoursMax: 200,
    prerequisiteText: "なし（ITパスポート相当の知識があると望ましい）",
    releaseName: "シラバス Ver.9.2・試験要綱 Ver.5.6（2026-12-01 確認）",
    officialUrl: "https://www.ipa.go.jp/shiken/kubun/fe.html",
    updateMemo:
      "IPA 公式の試験区分ページ・試験要綱 Ver.5.6・FE シラバス Ver.9.2・2027年度の新試験制度の検討状況ページを2026-12-01に確認。CBT、科目A 90分60問・科目B 100分20問、IRT で各科目600点以上が合格。科目A の分野別出題数は非公表のためアプリ独自の配点。",
    sortOrder: 20,
    categories: [
      ["basic-theory", "基礎理論（アルゴリズムとプログラミングを含む）", 15],
      ["computer-systems", "コンピュータシステム", 15],
      ["technical-elements", "技術要素（DB・ネットワーク・セキュリティ等）", 25],
      ["development-technology", "開発技術", 5],
      ["management", "マネジメント系", 10],
      ["strategy", "ストラテジ系", 15],
      ["subject-b", "科目B形式（アルゴリズムと情報セキュリティ）", 15],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-ipa-fe-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  categoryTargets: [
    ["basic-theory", 9],
    ["computer-systems", 9],
    ["technical-elements", 15],
    ["development-technology", 3],
    ["management", 6],
    ["strategy", 9],
    ["subject-b", 9],
  ],
  difficulties: [
    ["EASY", 14],
    ["MEDIUM", 32],
    ["HARD", 14],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const jdlaGKentei: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_jdla",
    slug: "jdla",
    name: "JDLA（日本ディープラーニング協会）",
    sortOrder: 70,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "jdla-g-kentei",
    name: "JDLA Deep Learning for GENERAL (G検定)",
    japaneseName: "G検定（ジェネラリスト検定）",
    portalCategory: "民間資格（AI）",
    description:
      "AI・ディープラーニングの基礎知識と、事業に活用するための法律・倫理を問うJDLAのジェネラリスト検定。人工知能の歴史、機械学習、ディープラーニングの手法と応用、生成AI、社会実装、AIに関する法律・契約とAI倫理・ガバナンスを学ぶコース",
    // 公式: オンライン（自宅受験）100分・145問程度、会場受験120分・145問程度（多肢選択式）。
    examDurationMinutes: 100,
    // アプリの模試は公開目標以内の60問とする。
    examQuestionCount: 60,
    // 合格基準は非公表。アプリの判定の目安として70%。
    passingScorePercent: 70,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 30,
    recommendedStudyHoursMax: 60,
    prerequisiteText: "受験資格の制限なし",
    releaseName: "シラバス2024 第1.4版（G2024#6〜適用、2026-12-01 確認）",
    officialUrl: "https://www.jdla.org/certificate/general/",
    updateMemo:
      "JDLA 公式の G検定ページとシラバスPDFを2026-12-01に確認。シラバス2024 第1.4版（2026-05-11）、G2024#6（2024年11月試験）から適用。オンライン100分・145問程度（会場120分）、多肢選択式、合格基準と分野別配点は非公表。法律問題は著作権法・個人情報保護法・AI推進法（令和7年法律第53号）・AI事業者ガイドライン第1.2版（2026-03-31）の現行版に基づく。",
    sortOrder: 10,
    categories: [
      ["ai-overview-history", "人工知能とは・人工知能をめぐる動向", 12],
      ["machine-learning", "機械学習の概要・数理統計", 17],
      ["deep-learning-fundamentals", "ディープラーニングの概要・要素技術", 18],
      ["deep-learning-applications", "ディープラーニングの応用例", 13],
      ["generative-ai", "生成AI・基盤モデル", 10],
      ["ai-social-implementation", "AIの社会実装に向けて", 8],
      ["ai-law-contracts", "AIに関する法律と契約", 12],
      ["ai-ethics-governance", "AI倫理・AIガバナンス", 10],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-jdla-g-kentei-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  categoryTargets: [
    ["ai-overview-history", 7],
    ["machine-learning", 10],
    ["deep-learning-fundamentals", 11],
    ["deep-learning-applications", 8],
    ["generative-ai", 6],
    ["ai-social-implementation", 5],
    ["ai-law-contracts", 7],
    ["ai-ethics-governance", 6],
  ],
  difficulties: [
    ["EASY", 15],
    ["MEDIUM", 33],
    ["HARD", 12],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const ipaItPassport: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_ipa",
    slug: "ipa",
    name: "IPA（情報処理技術者試験）",
    sortOrder: 60,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "ipa-it-passport",
    name: "ITパスポート試験",
    japaneseName: "ITパスポート試験（iパス）",
    portalCategory: "国家試験（入門）",
    description:
      "企業活動・法務・経営戦略・システム戦略（ストラテジ系）、開発技術・プロジェクトマネジメント・サービスマネジメント・システム監査（マネジメント系）、基礎理論・コンピュータシステム・データベース・ネットワーク・情報セキュリティ（テクノロジ系）を学ぶ、IPA の国家試験の入門資格のコース",
    examDurationMinutes: 120,
    // 本試験と同じ100問（本試験は92問で採点、8問は評価用）。
    examQuestionCount: 100,
    // 本試験は IRT による1,000点満点で総合600点以上かつ各分野300点以上。アプリの判定は正答率60%で代用する。
    passingScorePercent: 60,
    difficultyLevel: 1,
    recommendedStudyHoursMin: 50,
    recommendedStudyHoursMax: 180,
    prerequisiteText: "なし（受験資格の制限なし）",
    releaseName: "シラバス Ver.6.5（2026-01-08 掲載）",
    officialUrl: "https://www3.jitec.ipa.go.jp/JitesCbt/html/about/range.html",
    updateMemo:
      "IPA 公式の試験内容ページとシラバス Ver.6.5（令和8年1月改訂、下請法を削除し中小受託取引適正化法を追加）を2026-12-01に確認。CBT・120分・四肢択一100問（総合評価92問、分野別はストラテジ32/マネジメント18/テクノロジ42問、残り8問は評価用）。IRTで1,000点満点、総合600点以上かつ各分野300点以上で合格。2027年度春頃に新試験制度（分野をビジネス／テクノロジ／セキュリティ・倫理へ再整理、120分・100問）へ移行予定。",
    sortOrder: 10,
    categories: [
      ["ip-strategy", "ストラテジ系（経営全般）", 35],
      ["ip-management", "マネジメント系（IT管理）", 20],
      ["ip-technology", "テクノロジ系（IT技術）", 45],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-ipa-it-passport-v1",
  reviewVersion: "session-review-v1",
  target: 100,
  // 公式の出題数（35/20/45問程度）どおりの配分。
  categoryTargets: [
    ["ip-strategy", 35],
    ["ip-management", 20],
    ["ip-technology", 45],
  ],
  // 入門資格のため EASY・MEDIUM を厚くする（公開した100問の実績）。
  difficulties: [
    ["EASY", 42],
    ["MEDIUM", 52],
    ["HARD", 6],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const ipaInformationSecurityManagement: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_ipa",
    slug: "ipa",
    name: "IPA（情報処理技術者試験）",
    sortOrder: 60,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "ipa-information-security-management",
    name: "Information Security Management Examination (SG)",
    japaneseName: "情報セキュリティマネジメント試験（SG）",
    portalCategory: "国家試験（基礎）",
    description:
      "情報セキュリティの概念と脅威・攻撃手法、ISMS とリスクマネジメント、技術的・人的・物理的対策、個人情報保護法・不正アクセス禁止法・サイバーセキュリティ基本法などの関連法規とガイドライン、関連分野（ネットワーク・システム監査・企業活動など）を学び、科目B形式の事例問題で業務現場の判断を練習する国家試験のコース",
    examDurationMinutes: 120,
    // 公式は科目A 48問＋科目B 12問の計60問・120分。アプリの模試は60問とする。
    examQuestionCount: 60,
    // 公式は IRT による総合評価点 600/1000。アプリの模試は正答率で判定するため 60%。
    passingScorePercent: 60,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 50,
    recommendedStudyHoursMax: 100,
    prerequisiteText: "なし（受験資格の制限なし）",
    releaseName: "シラバス Ver.4.1（2025-04-17 掲載）",
    officialUrl: "https://www.ipa.go.jp/shiken/kubun/sg.html",
    updateMemo:
      "IPA 公式の試験区分ページ・出題範囲ページ・シラバス Ver.4.1・試験制度見直しページを2026-12-01に確認。CBT 随時実施、120分・60問（科目A 48問・科目B 12問）、IRT で600/1000以上が合格。2027年度春頃に新制度へ移行予定（SG は継続）。2026-12-28〜2027年1月下旬は CBT のシステム更改で休止。",
    sortOrder: 30,
    categories: [
      ["sg-security-concepts", "情報セキュリティ全般（概念・脅威・攻撃手法・暗号と認証）", 18],
      ["sg-security-management", "情報セキュリティ管理（ISMS・リスクマネジメント・インシデント管理）", 17],
      ["sg-security-measures", "情報セキュリティ対策（技術的・人的・物理的対策）", 17],
      ["sg-laws-guidelines", "情報セキュリティ関連法規・ガイドライン", 15],
      ["sg-related-fields", "関連分野（テクノロジ・マネジメント・ストラテジ）", 13],
      ["sg-case-studies", "科目B 事例（業務現場の情報セキュリティ管理）", 20],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-ipa-sg-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  // 科目A 48問（重点分野40＋関連分野8）と科目B 12問の構成に合わせた配分。
  categoryTargets: [
    ["sg-security-concepts", 11],
    ["sg-security-management", 10],
    ["sg-security-measures", 10],
    ["sg-laws-guidelines", 9],
    ["sg-related-fields", 8],
    ["sg-case-studies", 12],
  ],
  difficulties: [
    ["EASY", 14],
    ["MEDIUM", 34],
    ["HARD", 12],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

/** Databricks Certified Data Engineer Associate（2026-05-04 公開版、試験ガイド 2026-08-06 更新）。Databricks の無料入門資格。 */
const databricksDataEngineerAssociate: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_databricks",
    slug: "databricks",
    name: "Databricks",
    sortOrder: 80,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "databricks-certified-data-engineer-associate",
    name: "Databricks Certified Data Engineer Associate",
    japaneseName: "Databricks 認定データエンジニア アソシエイト",
    portalCategory: "Associate",
    description:
      "Databricks Data Intelligence Platform（Delta Lake・Unity Catalog・コンピュート）、Auto Loader・COPY INTO・Lakeflow Connect によるデータ取り込み、PySpark/SQL による変換とメダリオン構成、Lakeflow Jobs のオーケストレーション、Git フォルダーと Declarative Automation Bundles による CI/CD、Spark UI による性能分析と Liquid Clustering、Unity Catalog の権限・行フィルター・列マスクを学ぶ入門資格のコース",
    // 公式: 採点対象45問（未採点を最大10問含むことがある）・90分・多肢選択式。
    examDurationMinutes: 90,
    examQuestionCount: 45,
    // 合格点は非公表（統計的に設定）。アプリの判定の目安として70%。
    passingScorePercent: 70,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 40,
    recommendedStudyHoursMax: 80,
    prerequisiteText:
      "なし（Databricks での6か月程度の実務経験と関連トレーニングを推奨）",
    releaseName: "2026-05-04 公開版（試験ガイド 2026-08-06 更新）",
    officialUrl:
      "https://www.databricks.com/learn/certification/data-engineer-associate",
    updateMemo:
      "Databricks 公式の認定ページと試験ガイド（Exam Published 2026-05-04、Exam Guide Updated 2026-08-06）を2026-12-01に確認。採点対象45問＋未採点最大10問、90分、多肢選択式、英語・日本語・ポルトガル語（ブラジル）・韓国語、オンライン監督または試験会場、有効期間2年。合格点は非公表。分野比率 6/21/22/16/10/10/15%。",
    sortOrder: 10,
    categories: [
      ["dbx-de-platform", "Databricks Intelligence Platform", 6],
      ["dbx-de-ingestion", "データの取り込みとロード", 21],
      ["dbx-de-transformation", "データ変換とモデリング", 22],
      ["dbx-de-lakeflow-jobs", "Lakeflow Jobs の活用", 16],
      ["dbx-de-cicd", "CI/CD の実装", 10],
      ["dbx-de-troubleshooting", "トラブルシューティング・監視・最適化", 10],
      ["dbx-de-governance", "ガバナンスとセキュリティ", 15],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-databricks-data-engineer-associate-v1",
  reviewVersion: "session-review-v1",
  // 品質ゲート（1資格60〜120問）に合わせて公開は60問。模試は本試験と同じ45問。
  target: 60,
  // 公式の分野比率（6/21/22/16/10/10/15%）に合わせた配分。
  categoryTargets: [
    ["dbx-de-platform", 3],
    ["dbx-de-ingestion", 13],
    ["dbx-de-transformation", 13],
    ["dbx-de-lakeflow-jobs", 10],
    ["dbx-de-cicd", 6],
    ["dbx-de-troubleshooting", 6],
    ["dbx-de-governance", 9],
  ],
  // 公開した60問の実績。
  difficulties: [
    ["EASY", 14],
    ["MEDIUM", 32],
    ["HARD", 14],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const databricksGenerativeAiEngineerAssociate: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_databricks",
    slug: "databricks",
    name: "Databricks",
    sortOrder: 80,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "databricks-certified-generative-ai-engineer-associate",
    name: "Databricks Certified Generative AI Engineer Associate",
    japaneseName: "Databricks 認定 Generative AI Engineer Associate",
    portalCategory: "Associate",
    description:
      "プロンプト設計とチェーン設計、RAG 向けのチャンク分割・文書抽出・再ランキング、AI Search（旧 Vector Search）のインデックスとエンドポイントの選び方、MLflow によるエージェントの記録と Unity Catalog への登録、Model Serving・Foundation Model APIs・ai_query() によるデプロイと推論、ガードレールとライセンスの考え方、MLflow の評価・トレース・推論テーブルによる評価と監視を学ぶアソシエイト資格のコース",
    examDurationMinutes: 90,
    // 公式: 採点対象45問（未採点問題が最大10問加わることがある）。
    examQuestionCount: 45,
    // 合格点は非公表のため、アプリの判定の目安として70%。
    passingScorePercent: 70,
    difficultyLevel: 3,
    recommendedStudyHoursMin: 40,
    recommendedStudyHoursMax: 80,
    prerequisiteText:
      "なし（推奨: 試験ガイドの生成 AI ソリューション業務の実務経験6か月以上）",
    releaseName: "Exam guide (Exam Published 2026-03-18)",
    officialUrl:
      "https://www.databricks.com/learn/certification/genai-engineer-associate",
    updateMemo:
      "Databricks 公式の認定ページと試験ガイド（Exam Published / Exam Guide Updated: 2026-03-18）を2026-12-01に確認。90分・採点対象45問（未採点最大10問）・英語/日本語/ポルトガル語(BR)/韓国語。合格点は非公表。分野 14/14/30/22/8/12%。",
    sortOrder: 20,
    categories: [
      ["dbx-genai-design-applications", "Design Applications", 14],
      ["dbx-genai-data-preparation", "Data Preparation", 14],
      ["dbx-genai-application-development", "Application Development", 30],
      [
        "dbx-genai-assembling-deploying",
        "Assembling and Deploying Applications",
        22,
      ],
      ["dbx-genai-governance", "Governance", 8],
      ["dbx-genai-evaluation-monitoring", "Evaluation and Monitoring", 12],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-dbx-genai-v1",
  reviewVersion: "session-review-v1",
  // 公式は採点対象45問だが、公開ゲート（1資格60〜120問）に合わせて60問を公開し、模試は45問とする（DECISIONS.md 参照）。
  target: 60,
  // 公式の重み（14/14/30/22/8/12%）を60問に最大剰余法で割り当てた配分（同率の端数は先の分野へ）。
  categoryTargets: [
    ["dbx-genai-design-applications", 9],
    ["dbx-genai-data-preparation", 8],
    ["dbx-genai-application-development", 18],
    ["dbx-genai-assembling-deploying", 13],
    ["dbx-genai-governance", 5],
    ["dbx-genai-evaluation-monitoring", 7],
  ],
  difficulties: [
    ["EASY", 12],
    ["MEDIUM", 34],
    ["HARD", 14],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const databricksDataAnalystAssociate: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_databricks",
    slug: "databricks",
    name: "Databricks",
    sortOrder: 80,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "databricks-certified-data-analyst-associate",
    name: "Databricks Certified Data Analyst Associate",
    japaneseName: "Databricks 認定 データアナリスト アソシエイト",
    portalCategory: "Associate",
    description:
      "Databricks Data Intelligence Platform と Unity Catalog によるデータ管理、データの取り込み、Databricks SQL と SQL ウェアハウスでのクエリ実行・分析と最適化、AI/BI ダッシュボードと可視化、AI/BI Genie スペース、データモデリング、データ保護を学ぶデータアナリスト向けのコース",
    examDurationMinutes: 90,
    // 公式は採点対象45問（採点対象外が最大10問加わることがある）・90分。アプリの模試は採点対象と同じ45問。
    examQuestionCount: 45,
    // 合格点は非公表（統計的に設定）。アプリの判定の目安として70%。
    passingScorePercent: 70,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 30,
    recommendedStudyHoursMax: 60,
    prerequisiteText:
      "なし（関連トレーニングの受講と、試験範囲の作業について6か月以上の実務経験を強く推奨）",
    releaseName:
      "Exam Guide August 2026（2026-10-19 用語更新版、2026-12-01 確認）",
    officialUrl:
      "https://www.databricks.com/learn/certification/data-analyst-associate",
    updateMemo:
      "Databricks 公式の認定ページと Exam Guide（August 2026、Exam Guide 更新 2026-10-08・試験反映 2026-10-19 の用語更新）を2026-12-01に確認。採点対象45問の多肢選択式（採点対象外が最大10問）、90分、英語のみ、オンライン監督または会場、合格点は非公表、有効期間2年。SQL は ANSI SQL、Python は出題なし。",
    sortOrder: 30,
    categories: [
      [
        "dbx-da-platform",
        "Understanding of Databricks Data Intelligence Platform",
        11,
      ],
      ["dbx-da-managing-data", "Managing Data", 8],
      ["dbx-da-importing-data", "Importing Data", 5],
      [
        "dbx-da-sql-queries",
        "Executing queries using Databricks SQL and SQL Warehouses",
        20,
      ],
      ["dbx-da-analyzing-queries", "Analyzing Queries", 15],
      [
        "dbx-da-dashboards",
        "Working with Dashboards and Visualizations",
        16,
      ],
      [
        "dbx-da-genie",
        "Developing, Sharing, and Maintaining AI/BI Genie Agents (Genie Spaces)",
        12,
      ],
      ["dbx-da-data-modeling", "Data Modeling with Databricks SQL", 5],
      ["dbx-da-securing-data", "Securing Data", 8],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-databricks-data-analyst-associate-v1",
  reviewVersion: "session-review-v1",
  // 本試験は45問だが、公開の品質ゲート（CLAUDE.md §8: 60〜120問）に合わせて60問を公開目標にする。
  target: 60,
  categoryTargets: [
    ["dbx-da-platform", 6],
    ["dbx-da-managing-data", 5],
    ["dbx-da-importing-data", 3],
    ["dbx-da-sql-queries", 12],
    ["dbx-da-analyzing-queries", 9],
    ["dbx-da-dashboards", 10],
    ["dbx-da-genie", 7],
    ["dbx-da-data-modeling", 3],
    ["dbx-da-securing-data", 5],
  ],
  // 公開した60問の実績。
  difficulties: [
    ["EASY", 8],
    ["MEDIUM", 40],
    ["HARD", 12],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const databricksMachineLearningAssociate: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_databricks",
    slug: "databricks",
    name: "Databricks",
    sortOrder: 80,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "databricks-certified-machine-learning-associate",
    name: "Databricks Certified Machine Learning Associate",
    japaneseName: "Databricks 認定 Machine Learning Associate",
    portalCategory: "Associate",
    description:
      "Unity Catalog の Feature Engineering と MLflow（トラッキング・Autologging・Unity Catalog のモデルレジストリとエイリアス）、Spark DataFrame での探索・前処理、学習パイプライン・交差検証・Optuna によるチューニングと評価指標・SHAP、Model Serving によるバッチ／リアルタイム／ストリーミング推論とデータプロファイリングによるドリフト監視を学ぶ、Databricks での機械学習の基本を問うアソシエイト資格のコース",
    examDurationMinutes: 90,
    // 2026-12-09 からの新試験は採点対象45問（旧試験は48問）。アプリの模試は45問。
    examQuestionCount: 45,
    // 合格点は非公表のため、アプリの判定の目安として70%。
    passingScorePercent: 70,
    difficultyLevel: 3,
    recommendedStudyHoursMin: 40,
    recommendedStudyHoursMax: 80,
    prerequisiteText:
      "なし（推奨: 試験ガイドの機械学習タスクを Databricks で6か月以上実践した経験と関連トレーニング）",
    releaseName: "Exam Guide updated 2026-11-10（新試験 2026-12-09〜）",
    officialUrl:
      "https://www.databricks.com/learn/certification/machine-learning-associate",
    updateMemo:
      "Databricks 公式の認定ページと試験ガイド（Exam Guide Updated 2026-11-10、Webassessor の新試験は 2026-12-09 から、現行試験は 2026-12-08 まで）を2026-12-01に確認。新試験: 90分・採点対象45問（未採点最大10問）・択一／複数選択、言語は英語（他言語は順次）。現行試験: 48問、英語/日本語/pt-BR/韓国語。合格点は非公表。新試験の分野 36/20/31/13%。",
    sortOrder: 40,
    categories: [
      ["dbxml-databricks-ml", "Databricks Machine Learning", 36],
      ["dbxml-data-processing", "Data Processing", 20],
      ["dbxml-model-development", "Model Development", 31],
      [
        "dbxml-deployment-monitoring",
        "Model Deployment and Monitoring",
        13,
      ],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-dbx-ml-associate-v1",
  reviewVersion: "session-review-v1",
  // 試験は45問だが、アプリの公開下限（60問）に合わせて60問とする。
  target: 60,
  // 新試験の重み（36/20/31/13%）を60問に最大剰余法で割り当てた配分。
  categoryTargets: [
    ["dbxml-databricks-ml", 22],
    ["dbxml-data-processing", 12],
    ["dbxml-model-development", 18],
    ["dbxml-deployment-monitoring", 8],
  ],
  difficulties: [
    ["EASY", 12],
    ["MEDIUM", 34],
    ["HARD", 14],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const linucLevel1: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_lpi_japan",
    slug: "lpi-japan",
    name: "LPI-Japan（LinuC）",
    sortOrder: 100,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "linuc-level1",
    name: "LinuC Level 1 (Exam 101 / 102) Version 11.0",
    japaneseName: "LinuC レベル1（101試験・102試験）Version 11.0",
    portalCategory: "Level 1",
    description:
      "LPI-Japan の Linux 技術者認定 LinuC レベル1 の101試験（インストール・起動とプロセス・ファイル操作・コマンド・パッケージ・ディスク・オープンソース）と102試験（シェルスクリプト・ネットワーク・システム管理・時刻とログ・セキュリティ・仮想化とクラウド）をまとめて学ぶコース",
    // 公式は 101・102 とも約60問・90分（アンケート5分を含み、解答は実質85分）。
    examDurationMinutes: 90,
    examQuestionCount: 60,
    // 合格点は非公表（公式 FAQ の目安は正解率65〜75%）。アプリの模試は 65%。
    passingScorePercent: 65,
    difficultyLevel: 1,
    recommendedStudyHoursMin: 40,
    recommendedStudyHoursMax: 120,
    prerequisiteText: "なし（受験の前提条件・前提資格なし）",
    releaseName: "LinuC-1 Version 11.0（2027-01-12 受験開始）",
    officialUrl: "https://linuc.org/linuc1/",
    updateMemo:
      "LinuC 公式の試験概要・101/102 出題範囲・Version 11.0 改訂記事・FAQ を2026-12-01に確認。Version 11.0 は2027-01-12 受験開始、Version 10.0 は2028-01-11 まで受験可。101・102 とも CBT・約60問・90分、2試験の合格（5年以内）で認定。合格点は非公表（目安65〜75%）。分野は主題ごとで、配点は公式の重要度の合計（各試験60）から算出。",
    sortOrder: 10,
    categories: [
      ["linuc101-install-access", "101: 1.01 Linux環境の利用とインストール", 7],
      ["linuc101-boot-process", "101: 1.02 システムの起動とプロセス管理", 6],
      ["linuc101-files-permissions", "101: 1.03 ファイル・ディレクトリの操作と管理", 11],
      ["linuc101-gnu-commands", "101: 1.04 GNUとUnixのコマンド", 12],
      ["linuc101-packages", "101: 1.05 リポジトリとパッケージ管理", 5],
      ["linuc101-disks-filesystems", "101: 1.06 ディスクとファイルシステムの構築", 7],
      ["linuc101-open-source", "101: 1.07 オープンソースの文化", 2],
      ["linuc102-shell-scripts", "102: 1.08 シェルおよびスクリプト", 7],
      ["linuc102-networking", "102: 1.09 ネットワークの構成と利用", 12],
      ["linuc102-system-admin", "102: 1.10 システム管理", 10],
      ["linuc102-time-logging", "102: 1.11 重要なシステムサービス", 7],
      ["linuc102-security", "102: 1.12 セキュリティ", 10],
      ["linuc102-virtualization-cloud", "102: 1.13 仮想化とクラウド環境の基礎", 4],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-linuc-level1-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  // 101・102 を各30問。主題ごとの重要度の合計（101: 8/7/13/15/6/9/2、102: 9/14/12/8/12/5）に比例。
  categoryTargets: [
    ["linuc101-install-access", 4],
    ["linuc101-boot-process", 4],
    ["linuc101-files-permissions", 6],
    ["linuc101-gnu-commands", 7],
    ["linuc101-packages", 3],
    ["linuc101-disks-filesystems", 4],
    ["linuc101-open-source", 2],
    ["linuc102-shell-scripts", 5],
    ["linuc102-networking", 7],
    ["linuc102-system-admin", 6],
    ["linuc102-time-logging", 4],
    ["linuc102-security", 6],
    ["linuc102-virtualization-cloud", 2],
  ],
  difficulties: [
    ["EASY", 14],
    ["MEDIUM", 32],
    ["HARD", 14],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

const ciscoCcna: CertificationPipelineConfig = {
  vendor: {
    id: "vendor_cisco",
    slug: "cisco",
    name: "Cisco",
    sortOrder: 90,
  },
  outlineVerifiedAt: new Date("2026-12-01T00:00:00.000Z"),
  certification: {
    slug: "cisco-ccna",
    name: "Cisco Certified Network Associate (CCNA)",
    japaneseName: "CCNA（Cisco 認定ネットワーク アソシエイト）",
    portalCategory: "Associate",
    description:
      "Cisco の CCNA 試験（200-301 CCNA v2.0、2027-02-03 から出題）の出題範囲に沿って、ネットワーク基盤と接続、スイッチング、IP ルーティング、ネットワークサービスとセキュリティ、AI とネットワーク運用管理を学ぶコース",
    // 公式: 120分。問題数・合格点は非公表。アプリの模試は独自設定。
    examDurationMinutes: 120,
    examQuestionCount: 60,
    passingScorePercent: 70,
    difficultyLevel: 2,
    recommendedStudyHoursMin: 120,
    recommendedStudyHoursMax: 250,
    prerequisiteText: "なし（公式の前提条件なし）",
    releaseName: "200-301 CCNA v2.0（2027-02-03 から出題。2026-12-01 確認）",
    officialUrl:
      "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccna/index.html",
    updateMemo:
      "CCNA v2.0（200-301 CCNA v2.0、2027-02-03 から出題。v1.1 は 2027-02-02 まで受験可）を対象に作成。Cisco 公式の CCNA ページと v2.0 Exam Topics を2026-12-01に確認。120分、英語・日本語、問題数と合格点は非公表のため模試はアプリ独自設定。分野と配点は公式の5分野（25/25/20/20/10%）。v2.0 で外れたトピックは扱わない。",
    sortOrder: 10,
    categories: [
      ["network-infrastructure", "ネットワーク基盤と接続", 25],
      ["switching-network-access", "スイッチングとネットワークアクセス", 25],
      ["ip-routing", "IP ルーティング", 20],
      ["network-services-security", "ネットワークサービスとセキュリティ", 20],
      ["ai-network-operations", "AI とネットワーク運用・管理", 10],
    ],
  },
  // API パイプラインは休眠。generationPrefix は記録用。
  generationPrefix: "dormant-api-cisco-ccna-v1",
  reviewVersion: "session-review-v1",
  target: 60,
  categoryTargets: [
    ["network-infrastructure", 15],
    ["switching-network-access", 15],
    ["ip-routing", 12],
    ["network-services-security", 12],
    ["ai-network-operations", 6],
  ],
  difficulties: [
    ["EASY", 12],
    ["MEDIUM", 32],
    ["HARD", 16],
  ],
  totalBudgetMicrosUsd: 0,
  maxApiCalls: 0,
  initialGeneration: { maxApiCalls: 0, budgetMicrosUsd: 0 },
};

export const CERTIFICATION_PIPELINE_CONFIGS = [
  awsCloudPractitioner,
  awsAiPractitioner,
  awsSolutionsArchitectAssociate,
  awsDeveloperAssociate,
  awsCloudOpsEngineerAssociate,
  awsDataEngineerAssociate,
  awsMachineLearningEngineerAssociate,
  awsSolutionsArchitectProfessional,
  awsGenerativeAiDeveloperProfessional,
  awsDevOpsEngineerProfessional,
  awsSecuritySpecialty,
  azureFundamentals,
  azureDataFundamentals,
  azureAiAppsAgentsDeveloper,
  azureAdministratorAssociate,
  azureAiCloudDeveloperAssociate,
  azureSolutionsArchitectExpert,
  googleCloudDigitalLeader,
  googleCloudAssociateCloudEngineer,
  securityComplianceIdentityFundamentals,
  googleCloudProfessionalCloudArchitect,
  googleCloudProfessionalDataEngineer,
  googleCloudProfessionalMachineLearningEngineer,
  outsystemsAssociateDeveloper,
  ipaItPassport,
  ipaFundamentalInformationTechnologyEngineer,
  ipaInformationSecurityManagement,
  jdlaGKentei,
  databricksDataEngineerAssociate,
  databricksGenerativeAiEngineerAssociate,
  databricksDataAnalystAssociate,
  databricksMachineLearningAssociate,
  linucLevel1,
  ciscoCcna,
] as const;

export function getCertificationPipelineConfig(slug: string) {
  const config = CERTIFICATION_PIPELINE_CONFIGS.find(
    (item) => item.certification.slug === slug,
  );
  if (!config) throw new Error(`PIPELINE_CONFIG_NOT_FOUND:${slug}`);
  return config;
}

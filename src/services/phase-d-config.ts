/**
 * Phase D: AWS Certified Cloud Practitioner (CLF-C02) の登録と問題パイプライン設定。
 *
 * 試験情報は 2026-11-29 に AWS 公式ページで確認した（DECISIONS.md 参照）。
 * - 65問（採点対象50＋採点対象外15）/ 90分 / 合格 700（100〜1,000 のスケールスコア）
 * - 出題分野: Cloud Concepts 24% / Security and Compliance 30% /
 *   Cloud Technology and Services 34% / Billing, Pricing, and Support 12%
 */
export const PHASE_D_VENDOR = {
  id: "vendor_aws",
  slug: "aws",
  name: "AWS",
  sortOrder: 20,
} as const;

export const PHASE_D_OUTLINE_VERIFIED_AT = new Date("2026-11-29T00:00:00.000Z");

export const PHASE_D_CERTIFICATION = {
  slug: "aws-certified-cloud-practitioner",
  name: "AWS Certified Cloud Practitioner (CLF-C02)",
  japaneseName: "AWS 認定 クラウドプラクティショナー（CLF-C02）",
  portalCategory: "Foundational",
  description:
    "AWSクラウドの基本概念、セキュリティとコンプライアンス、主要サービス、料金とサポートを学ぶ入門資格のコース",
  examDurationMinutes: 90,
  examQuestionCount: 65,
  // 公式はスケールスコア 700/1000。アプリの模試は正答率で判定するため 70% とする。
  passingScorePercent: 70,
  difficultyLevel: 1,
  recommendedStudyHoursMin: 20,
  recommendedStudyHoursMax: 40,
  prerequisiteText:
    "なし（公式の目安は最大6か月程度のAWSクラウド利用経験。必須ではない）",
  releaseName: "CLF-C02 Exam Guide v1.3（2026-10-29）",
  officialUrl:
    "https://aws.amazon.com/certification/certified-cloud-practitioner/",
  examGuideUrl:
    "https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html",
  categories: [
    ["cloud-concepts", "Cloud Concepts", 24],
    ["security-compliance", "Security and Compliance", 30],
    ["cloud-technology-services", "Cloud Technology and Services", 34],
    ["billing-pricing-support", "Billing, Pricing, and Support", 12],
  ],
} as const;

export const PHASE_D_GENERATION_PREFIX = "phase-d-aws-clf-c02-v1";
export const PHASE_D_REVIEW_VERSION = "phase-d-final-review-aws-v1";
/** 公開目標。本試験と同じ65問にし、模試をフルサイズで出せるようにする。 */
export const PHASE_D_TARGET = 65;
/** 生成＋レビュー＋補充の合計上限（USD マイクロ単位）。オーナー承認額を超えない。 */
export const PHASE_D_TOTAL_BUDGET_MICROS_USD = 4_500_000;
export const PHASE_D_MAX_API_CALLS = 70;

/** 出題分野ごとの公開目標（配点比率 × 65 を整数化。合計 65）。 */
export const phaseDPlan = {
  slug: PHASE_D_CERTIFICATION.slug,
  categories: [
    ["cloud-concepts", 16],
    ["security-compliance", 19],
    ["cloud-technology-services", 22],
    ["billing-pricing-support", 8],
  ],
} as const;

export const phaseDDifficulties = [
  ["EASY", 13],
  ["MEDIUM", 39],
  ["HARD", 13],
] as const;

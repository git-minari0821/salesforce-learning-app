export const PHASE40_GENERATION_PREFIX =
  "phase40-marketing-credentials-summer26-v1";
export const PHASE40_REVIEW_VERSION = "phase40-final-review-summer26-v1";
export const PHASE40_TOTAL_BUDGET_MICROS_USD = 10_500_000;
export const PHASE40_MINIMUM_TARGET = 60;

export const phase40Plans = [
  {
    slug: "salesforce-certified-marketing-cloud-administrator",
    categories: [
      ["digital-marketing-proficiency", 8],
      ["subscriber-data-management", 11],
      ["setup", 23],
      ["channel-management", 10],
      ["maintenance", 8],
    ],
  },
  {
    slug: "salesforce-certified-marketing-cloud-email-specialist",
    categories: [
      ["email-marketing-best-practices", 6],
      ["content-creation-delivery", 14],
      ["marketing-automation", 16],
      ["subscriber-data-management", 16],
      ["insights-analytics", 8],
    ],
  },
  {
    slug: "salesforce-certified-marketing-cloud-developer",
    categories: [
      ["data-modeling", 8],
      ["programmatic-languages", 21],
      ["api", 13],
      ["data-management", 13],
      ["security", 5],
    ],
  },
] as const;

export const PHASE41_GENERATION_PREFIX =
  "phase41-data-designer-credentials-summer26-v1";
export const PHASE41_REVIEW_VERSION = "phase41-final-review-summer26-v1";
export const PHASE41_TOTAL_BUDGET_MICROS_USD = 6_200_000;
export const PHASE41_MAX_API_CALLS = 100;
export const PHASE41_MINIMUM_TARGET = 60;

export const phase41Plans = [
  {
    slug: "salesforce-certified-crm-analytics-consultant",
    categories: [
      ["admin-configuration", 10],
      ["data-layer", 14],
      ["security", 10],
      ["analytics-dashboard-design", 8],
      ["analytics-dashboard-implementation", 11],
      ["einstein-discovery", 7],
    ],
  },
  {
    slug: "salesforce-certified-strategy-designer",
    categories: [
      ["value-design", 19],
      ["tools-artifacts", 14],
      ["intangible-deliverables", 16],
      ["leveraging-adjacent-roles-skills", 11],
    ],
  },
] as const;

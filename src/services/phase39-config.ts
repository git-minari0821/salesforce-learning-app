export const PHASE39_GENERATION_PREFIX =
  "phase39-architect-credentials-summer26-v1";
export const PHASE39_REVIEW_VERSION = "phase39-final-review-summer26-v1";
export const PHASE39_TARGET = 80;
export const PHASE39_TOTAL_BUDGET_MICROS_USD = 21_000_000;
export const PHASE39_RECALCULATE_MICROS_USD = 20_000_000;

export const phase39Plans = [
  {
    slug: "salesforce-certified-data-architect",
    categories: [
      ["data-modeling-database-design", 20],
      ["master-data-management", 4],
      ["salesforce-data-management", 20],
      ["data-governance", 8],
      ["large-data-volume-considerations", 16],
      ["data-migration", 12],
    ],
  },
  {
    slug: "salesforce-certified-sharing-visibility-architect",
    categories: [
      ["object-field-permissions", 22],
      ["record-level-access", 31],
      ["access-to-other-data", 13],
      ["security-model-implications", 14],
    ],
  },
  {
    slug: "salesforce-certified-integration-architect",
    categories: [
      ["current-system-landscape", 6],
      ["business-needs", 9],
      ["integration-requirements", 18],
      ["integration-solution-design", 22],
      ["integration-solution-build", 19],
      ["integration-maintenance", 6],
    ],
  },
  {
    slug: "salesforce-certified-identity-access-management-architect",
    categories: [
      ["identity-management-concepts", 10],
      ["accepting-third-party-identity", 13],
      ["salesforce-as-identity-provider", 10],
      ["access-management-best-practices", 9],
      ["salesforce-identity", 7],
      ["external-identity", 11],
    ],
  },
] as const;

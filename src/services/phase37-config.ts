export const PHASE37_GENERATION_PREFIX =
  "phase37-current-credentials-summer26-v1";
export const PHASE37_REVIEW_VERSION = "phase37-final-review-summer26-v1";

export const phase37Plans = [
  {
    slug: "salesforce-certified-agentforce-specialist",
    categories: [
      ["prompt-engineering", 24],
      ["data-360-fundamentals", 24],
      ["ai-agents", 42],
      ["testing-deployment-maintenance", 12],
      ["governance-observability", 12],
      ["multi-agent-orchestration", 6],
    ],
  },
  {
    slug: "salesforce-certified-data-architect",
    categories: [
      ["data-modeling-database-design", 30],
      ["master-data-management", 6],
      ["salesforce-data-management", 30],
      ["data-governance", 12],
      ["large-data-volume-considerations", 24],
      ["data-migration", 18],
    ],
  },
] as const;

export const phase37Roadmap = [
  "salesforce-certified-agentforce-specialist",
  "salesforce-certified-data-architect",
  "salesforce-certified-sharing-and-visibility-architect",
  "salesforce-certified-integration-architect",
  "salesforce-certified-identity-and-access-management-architect",
  "salesforce-certified-marketing-cloud-administrator",
  "salesforce-certified-marketing-cloud-email-specialist",
  "salesforce-certified-marketing-cloud-developer",
  "salesforce-certified-crm-analytics-consultant",
  "salesforce-certified-strategy-designer",
] as const;

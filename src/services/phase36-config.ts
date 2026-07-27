export const PHASE36_GENERATION_PREFIX = "phase36-consultants-summer26-v1";
export const PHASE36_REVIEW_VERSION = "phase36-final-review-summer26-v1";

export const phase36Plans = [
  {
    slug: "salesforce-certified-sales-cloud-consultant",
    categories: [
      ["sales-lifecycle", 24],
      ["consulting-implementation-strategies", 30],
      ["practical-sales-cloud-expertise", 29],
      ["data-management", 22],
      ["predictive-generative-ai", 15],
    ],
  },
  {
    slug: "salesforce-certified-service-cloud-consultant",
    categories: [
      ["industry-knowledge", 14],
      ["implementation-strategies", 14],
      ["service-cloud-solution-design", 18],
      ["knowledge-management", 14],
      ["intake-interaction-channels", 16],
      ["case-management", 16],
      ["contact-center-analytics", 16],
      ["integrations", 12],
    ],
  },
  {
    slug: "salesforce-certified-experience-cloud-consultant",
    categories: [
      ["experience-cloud-basics", 10],
      ["sharing-visibility-licensing", 20],
      ["branding-personalization-content", 18],
      ["templates-themes", 12],
      ["user-creation-authentication", 16],
      ["adoption-analytics", 6],
      ["administration-setup-configuration", 30],
      ["customization-considerations-limitations", 8],
    ],
  },
  {
    slug: "salesforce-certified-field-service-consultant",
    categories: [
      ["managing-resources", 19],
      ["managing-work-orders", 28],
      ["scheduling-optimization", 34],
      ["configuring-mobility", 12],
      ["managing-inventory", 9],
      ["managing-assets", 6],
      ["configuring-maintenance-plans", 6],
      ["permissions-sharing", 6],
    ],
  },
] as const;

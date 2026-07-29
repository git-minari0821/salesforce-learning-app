export type AnalyticsConsentChoice = "necessary" | "analytics";

export type AnalyticsConsent = {
  choice: AnalyticsConsentChoice;
  version: 1;
  acceptedAt: string;
};

export const ANALYTICS_EVENTS = [
  "sign_up",
  "login",
  "logout",
  "view_certification",
  "start_practice",
  "finish_practice",
  "start_mock_exam",
  "finish_mock_exam",
  "review_incorrect",
  "toggle_favorite",
  "view_pricing",
  "purchase_click",
  "open_customer_portal",
  "beta_apply",
  "contact_submit",
  "question_feedback_submit",
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];
export type AnalyticsParameter =
  | "certification_slug"
  | "practice_mode"
  | "question_count"
  | "result_bucket"
  | "source_page";
